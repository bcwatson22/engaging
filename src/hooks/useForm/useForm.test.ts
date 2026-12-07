import { act, renderHook } from '@testing-library/react';
import type { ChangeEvent, FocusEvent } from 'react';

import {
  type Control,
  errorFor,
  useForm,
  type UseFormOptions,
} from './useForm';

type Name = 'name' | 'code';

type SetupOptions = {
  /* Which fields have a control on screen. */
  rendered: Name[];
};

const initial: Record<Name, string> = { name: '', code: '' };
const patternMessage = 'Enter a code of four capital letters.';
const pattern = '[A-Z]{4}';
const fullName = 'Ada Lovelace';

/* Controls carrying real constraints, so their validity is the browser's
   own rather than something the test asserts. */
const buildControls = (): Record<Name, Control> => {
  const name = document.createElement('input');
  name.type = 'text';
  name.required = true;

  const code = document.createElement('input');
  code.type = 'text';
  code.pattern = pattern;

  document.body.append(name, code);

  return { name, code };
};

const setup = (
  options?: Partial<SetupOptions>,
  params?: Partial<UseFormOptions<Name>>,
) => {
  const { rendered: shown }: SetupOptions = {
    rendered: ['name', 'code'],
    ...options,
  };

  const hook = renderHook(() =>
    useForm<Name>({ initial, patternMessage, ...params }),
  );
  const controls = buildControls();

  /* Handed over through the refs they register with, as a component's
     controls are. */
  act(() => {
    for (const name of shown)
      hook.result.current.register(name).ref(controls[name]);
  });

  /* What a controlled input does: the DOM value changes, then the hook is
     told. */
  const type = (name: Name, value: string): void => {
    const target = controls[name];
    target.value = value;

    act(() =>
      hook.result.current
        .register(name)
        .onChange({ target } as ChangeEvent<Control>),
    );
  };

  /* act hands back a thenable rather than what its callback returned. */
  const validate = (): boolean => {
    let isValid = false;

    act(() => {
      isValid = hook.result.current.validate();
    });

    return isValid;
  };

  const blur = (name: Name): void =>
    act(() =>
      hook.result.current
        .check(name)
        .onBlur({ target: controls[name] } as FocusEvent<Control>),
    );

  return { ...hook, controls, type, blur, validate };
};

describe('errorFor', () => {
  const control = (value: string): Control => {
    const input = document.createElement('input');
    input.required = true;
    input.pattern = pattern;
    input.value = value;

    return input;
  };

  it('finds nothing wrong with a valid control', () => {
    expect(errorFor(control('ABCD'))).toBe('');
  });

  it(`gives the browser's own message for what is wrong`, () => {
    const empty = control('');

    expect(errorFor(empty)).toBe(empty.validationMessage);
  });

  /* The browser's "Please match the requested format" tells nobody what
     the format is. */
  it('says what the pattern wants, given a message for it', () => {
    expect(errorFor(control('abcd'), patternMessage)).toBe(patternMessage);
  });

  it(`falls back to the browser's message for a pattern with none`, () => {
    const wrong = control('abcd');

    expect(errorFor(wrong)).toBe(wrong.validationMessage);
  });
});

describe('useForm', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('the values', () => {
    it('starts with the values it was given', () => {
      const { result } = setup({}, { initial: { name: 'Ada', code: 'ABCD' } });

      expect(result.current.values).toStrictEqual({
        name: 'Ada',
        code: 'ABCD',
      });
    });

    it('binds each control by name and value', () => {
      const { result } = setup({}, { initial: { name: 'Ada', code: '' } });

      expect(result.current.register('name')).toMatchObject({
        name: 'name',
        value: 'Ada',
      });
    });

    it('keeps what is typed', () => {
      const { result, type } = setup();

      type('name', fullName);

      expect(result.current.values.name).toBe(fullName);
    });
  });

  describe('the controls', () => {
    it('has no control for a field not yet on screen', () => {
      const { result } = setup({ rendered: [] });

      expect(result.current.control('name')).toBeNull();
    });

    it('reaches a control through the ref it registered with', () => {
      const { result, controls } = setup();

      expect(result.current.control('name')).toBe(controls.name);
    });
  });

  describe('judging a field', () => {
    /* Being told a field is wrong while still typing its first character is
       what everyone hates about form validation. */
    it('says nothing while a field is first being typed in', () => {
      const { result, type } = setup();

      type('code', 'a');

      expect(result.current.errors.code).toBeUndefined();
    });

    it('judges a field once it has been left', () => {
      const { result, type, blur } = setup();

      type('code', 'abcd');
      blur('code');

      expect(result.current.errors.code).toBe(patternMessage);
    });

    it('marks a field it judged wrong as invalid', () => {
      const { result, blur } = setup();

      blur('name');

      expect(result.current.check('name')['aria-invalid']).toBe(true);
    });

    it('leaves a field never judged as valid', () => {
      const { result } = setup();

      expect(result.current.check('name')['aria-invalid']).toBe(false);
    });

    it('clears an error as soon as the field is put right', () => {
      const { result, type, blur } = setup();

      type('code', 'abcd');
      blur('code');
      type('code', 'ABCD');

      expect(result.current.errors.code).toBe('');
    });
  });

  describe('validating', () => {
    it('passes a form with nothing wrong', () => {
      const { type, validate } = setup();

      type('name', fullName);

      expect(validate()).toBe(true);
    });

    it('fails a form with a field wrong', () => {
      const { validate } = setup();

      expect(validate()).toBe(false);
    });

    it('marks every wrong field, visited or not', () => {
      const { result, type, controls, validate } = setup();

      type('code', 'abcd');
      validate();

      expect(result.current.errors).toStrictEqual({
        name: controls.name.validationMessage,
        code: patternMessage,
      });
    });

    /* Submitting counts as having finished with every field. */
    it('clears a correction as it is typed after a failed submit', () => {
      const { result, type, validate } = setup();

      validate();
      type('name', fullName);

      expect(result.current.errors.name).toBe('');
    });

    /* In the order the form declares them, which is the order they show. */
    it('moves focus to the first field wrong', () => {
      const { type, controls, validate } = setup();

      type('code', 'abcd');
      validate();

      expect(controls.name).toHaveFocus();
    });

    it('skips a field that is right on its way to one that is wrong', () => {
      const { type, controls, validate } = setup();

      type('name', fullName);
      type('code', 'abcd');
      validate();

      expect(controls.code).toHaveFocus();
    });

    /* Stealing focus into a field on page load would be hostile. */
    it('leaves focus alone until a submit fails', () => {
      const { controls } = setup();

      expect(controls.name).not.toHaveFocus();
    });

    /* A field that isn't rendered can't be wrong. */
    it('passes over a field with no control on screen', () => {
      const { type, validate } = setup({ rendered: ['code'] });

      type('code', 'ABCD');

      expect(validate()).toBe(true);
    });
  });

  describe('a rejection from the server', () => {
    it('marks the fields it named', () => {
      const { result } = setup();

      const taken = 'That code is taken.';

      act(() => result.current.reject(['code'], taken));

      expect(result.current.errors).toStrictEqual({ code: taken });
    });
  });

  describe('resetting', () => {
    it('puts back the values it started with', () => {
      const { result, type } = setup();

      type('name', fullName);
      act(() => result.current.reset());

      expect(result.current.values).toStrictEqual(initial);
    });

    it('forgets its errors', () => {
      const { result, blur } = setup();

      blur('name');
      act(() => result.current.reset());

      expect(result.current.errors).toStrictEqual({});
    });

    /* Emptied fields are invalid again, and would all be marked at once. */
    it('forgets which fields were visited', () => {
      const { result, type, blur } = setup();

      blur('code');
      act(() => result.current.reset());
      type('code', 'a');

      expect(result.current.errors.code).toBeUndefined();
    });
  });
});
