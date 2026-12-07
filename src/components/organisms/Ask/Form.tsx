'use client';

import type { FormEvent, ReactNode } from 'react';

import { questionField } from '@/constants/ask';

import { useBox } from './Box';

type Props = {
  children: ReactNode;
};

/* The question form. Rendered on the server inside, and complete without
   JavaScript: a GET to /ask, so with no script a question lands on that page
   with the field filled in.

   Once the answer island has loaded it takes the submit instead, through the
   Box. Before then nothing here stops the GET, so a question sent in the
   moment before the island arrives still goes somewhere. */
const Form = ({ children }: Props) => {
  const { form, sendRef } = useBox();

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    const send = sendRef.current;

    if (!send) return;

    event.preventDefault();

    /* An example button carries its own question under the same name as
       the field. The button that sent the form says which one was meant. */
    const { submitter } = event.nativeEvent as SubmitEvent;
    const isExample =
      submitter instanceof HTMLButtonElement &&
      submitter.name === questionField;

    send((isExample ? submitter.value : form.values[questionField]).trim());
  };

  return (
    <form
      ref={form.formRef}
      method="get"
      action="/ask"
      className="ask-form"
      onSubmit={onSubmit}
    >
      {children}
    </form>
  );
};

export { Form };
export type { Props as FormProps };
