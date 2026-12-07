'use client';

import type { KeyboardEvent } from 'react';

import { maxQuestion, minQuestion, questionField } from '@/constants/ask';

import { useBox } from './Box';

type Props = {
  id: string;
};

/* The question itself, bound to the Box's form so the dialog can focus it
   and the form can read it without looking for either. The value is
   rendered on the server too, so a question that arrived at /ask with no
   script is already in it.

   Not required: a question from the examples submits this same form, and
   must not be held up by an empty field. Length is checked again before
   anything is sent. */
const Field = ({ id }: Props) => {
  const { form, sendRef } = useBox();

  /* Enter sends, as it does in a search box; Shift+Enter still makes a new
     line for the rare question that needs one. Only once the answer island
     can take the question: before then, Enter types a new line as any
     textarea does, rather than sending the form off to /ask. */
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (!sendRef.current) return;
    if (event.key !== 'Enter' || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;

    event.preventDefault();
    form.formRef.current?.requestSubmit();
  };

  return (
    <textarea
      {...form.register(questionField)}
      id={id}
      rows={2}
      minLength={minQuestion}
      maxLength={maxQuestion}
      autoComplete="off"
      onKeyDown={onKeyDown}
    />
  );
};

export { Field };
export type { Props as FieldProps };
