'use client';

import {
  type ChangeEvent,
  type FocusEvent,
  type RefCallback,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

type Control = HTMLInputElement | HTMLTextAreaElement;

type Values<Name extends string> = Record<Name, string>;
type Errors<Name extends string> = Partial<Record<Name, string>>;

type Options<Name extends string> = {
  initial: Values<Name>;
  /* The browser's message for a pattern mismatch is "Please match the
     requested format", which tells nobody anything, so a form with a pattern
     says what it wants instead. */
  patternMessage?: string;
};

/* What binds a control to the form: spread onto the input or textarea. */
type Registered<Name extends string> = {
  name: Name;
  ref: RefCallback<Control>;
  value: string;
  onChange: (event: ChangeEvent<Control>) => void;
};

/* What judges it, spread alongside, for a field that shows its own errors. */
type Checked = {
  onBlur: (event: FocusEvent<Control>) => void;
  'aria-invalid': boolean;
};

type Return<Name extends string> = {
  values: Values<Name>;
  errors: Errors<Name>;
  formRef: RefObject<HTMLFormElement | null>;
  register: (name: Name) => Registered<Name>;
  check: (name: Name) => Checked;
  control: (name: Name) => Control | null;
  validate: () => boolean;
  reject: (names: readonly string[], message: string) => void;
  reset: () => void;
};

/* The browser's own messages, rather than strings written here: already
   translated, already matching what the constraints actually say, and still
   correct if one changes. */
const errorFor = (
  { validity: { valid, patternMismatch }, validationMessage }: Control,
  patternMessage?: string,
): string => {
  if (valid) return '';

  return patternMismatch && patternMessage ? patternMessage : validationMessage;
};

/* The form handling the site's two forms share: the contact form and the
   answer box.

   Controls are reached through the refs they register with, never looked up
   in the document by id or name, so a form works wherever it is rendered and
   a renamed field fails to compile rather than quietly finding nothing.

   Values are controlled, so React 19's automatic form reset after an action
   cannot discard what someone typed when a send fails. Losing a message to a
   rate limit would be a worse bug than the rate limit. */
const useForm = <Name extends string>({
  initial,
  patternMessage,
}: Options<Name>): Return<Name> => {
  const formRef = useRef<HTMLFormElement>(null);
  const controls = useRef<Partial<Record<Name, Control | null>>>({});
  const [values, setValues] = useState<Values<Name>>(initial);
  const [errors, setErrors] = useState<Errors<Name>>({});

  /* Which fields have been left at least once. A field is not judged until
     someone has finished with it: being told your email is invalid while
     still typing the first character is the thing everyone hates about form
     validation. After that first blur it revalidates on every keystroke, so a
     correction clears as soon as it is right. */
  const [touched, setTouched] = useState<Partial<Record<Name, boolean>>>({});

  /* Counts rejected submits. Focus cannot be moved from inside a form
     action, since React commits the resulting render afterwards and the call
     is lost, so validate bumps this and an effect moves focus once the fields
     have actually been marked. */
  const [rejections, setRejections] = useState<number>(0);

  /* In the order the form declares its fields, which is the order they are
     shown in, so focus lands on the first one wrong. Read once: the fields a
     form has don't change while it's on screen. */
  const [names] = useState<Name[]>(() => Object.keys(initial) as Name[]);

  const control = useCallback(
    (name: Name): Control | null => controls.current[name] ?? null,
    [],
  );

  /* Not on the first render: 0 rejections means nobody has submitted, and
     stealing focus into a field on page load would be hostile.

     Reads each control's validity rather than querying `:invalid`. That
     selector is the obvious way to write this and is not dependable: jsdom
     matched the email input while skipping an equally invalid text input
     above it. */
  useEffect(() => {
    if (rejections === 0) return;

    names
      .map((name) => controls.current[name])
      .find((element) => element && !element.validity.valid)
      ?.focus();
  }, [names, rejections]);

  const register = (name: Name): Registered<Name> => ({
    name,
    ref: (element) => {
      controls.current[name] = element;
    },
    value: values[name],
    onChange: ({ target }) => {
      setValues((previous) => ({ ...previous, [name]: target.value }));

      /* Only once touched. `target.validity` already reflects the keystroke
         being handled, so this needs no separate read of the new value. */
      if (touched[name])
        setErrors((previous) => ({
          ...previous,
          [name]: errorFor(target, patternMessage),
        }));
    },
  });

  const check = (name: Name): Checked => ({
    onBlur: ({ target }) => {
      setTouched((previous) => ({ ...previous, [name]: true }));
      setErrors((previous) => ({
        ...previous,
        [name]: errorFor(target, patternMessage),
      }));
    },
    'aria-invalid': Boolean(errors[name]),
  });

  /* Checked on submit as well as on blur, because a field never visited was
     never blurred. Submitting counts as having finished with every field, so
     from here corrections clear as they are typed rather than on the next
     blur. Works despite noValidate, which only suppresses the browser's own
     error bubbles. */
  const validate = (): boolean => {
    /* A field that isn't rendered can't be wrong. */
    const found = names.map((name): [Name, string] => {
      const element = controls.current[name];

      return [name, element ? errorFor(element, patternMessage) : ''];
    });

    if (found.every(([, error]) => !error)) return true;

    setErrors(Object.fromEntries(found) as Errors<Name>);
    setTouched(
      Object.fromEntries(names.map((name) => [name, true])) as Partial<
        Record<Name, boolean>
      >,
    );
    setRejections((count) => count + 1);

    return false;
  };

  /* What the server said, when it disagrees with the browser. Plain strings,
     as they arrive in its response. */
  const reject = (rejected: readonly string[], message: string): void =>
    setErrors(
      Object.fromEntries(
        rejected.map((name) => [name, message]),
      ) as Errors<Name>,
    );

  /* Emptied fields are invalid again, so the form must forget they were ever
     touched or it would immediately mark them all. */
  const reset = (): void => {
    setValues(initial);
    setErrors({});
    setTouched({});
  };

  return {
    values,
    errors,
    formRef,
    register,
    check,
    control,
    validate,
    reject,
    reset,
  };
};

export { errorFor, useForm };
export type {
  Control,
  Checked,
  Errors as FormErrors,
  Options as UseFormOptions,
  Registered,
  Return as UseFormReturn,
  Values as FormValues,
};
