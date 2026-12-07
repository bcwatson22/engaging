'use client';

import { type RefObject, useActionState, useEffect, useRef } from 'react';

import {
  empty,
  honeypotField,
  patternMessage,
  rejectedMessage,
  type Field,
  type Outcome,
} from '@/constants/contact';
import { sendContact } from '@/data/functions/sendContact';
import { useForm, type UseFormReturn } from '@/hooks/useForm/useForm';

type Return = Pick<
  UseFormReturn<Field>,
  'values' | 'errors' | 'formRef' | 'register' | 'check'
> & {
  outcome: Outcome;
  isPending: boolean;
  statusRef: RefObject<HTMLOutputElement | null>;
  submit: (payload: FormData) => void;
};

/* The contact form's own part: sending, and what a send comes back with. The
   fields, their validation and focusing the first wrong one are useForm's,
   shared with the answer box. */
const useContact = (): Return => {
  const form = useForm<Field>({ initial: empty, patternMessage });
  const { values, validate, reject, reset } = form;
  const statusRef = useRef<HTMLOutputElement>(null);

  /* Captured after mount rather than during render: the server and the client
     would produce different values and hydration would complain. A ref, since
     nothing renders from it and it is written before a submit is possible. */
  const renderedAt = useRef<number>(0);

  useEffect(() => {
    renderedAt.current = Date.now();
  }, []);

  const send = async (_previous: Outcome, data: FormData): Promise<Outcome> => {
    if (!validate()) return 'idle';

    const result = await sendContact({
      ...values,
      /* Asserted rather than defaulted: the honeypot is always rendered
         inside this form, so FormData always carries it. A missing one would
         mean a post that never rendered the form, which cannot reach here. */
      [honeypotField]: data.get(honeypotField) as string,
      renderedAt: renderedAt.current,
    });

    if (result.outcome === 'sent') reset();

    if (result.outcome === 'invalid') reject(result.fields, rejectedMessage);

    return result.outcome;
  };

  const [outcome, submit, isPending] = useActionState<Outcome, FormData>(
    send,
    'idle',
  );

  /* Focus moves to the outcome rather than being left on the button, so a
     screen reader hears the result. Not for `idle`, which is what a failed
     client-side check returns: focus has already gone to the bad field. */
  useEffect(() => {
    if (outcome !== 'idle') statusRef.current?.focus();
  }, [outcome]);

  return { ...form, outcome, isPending, statusRef, submit };
};

export { useContact };
export type { Return };
