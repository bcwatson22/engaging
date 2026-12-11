'use client';

import {
  createContext,
  type ReactNode,
  type RefObject,
  use,
  useCallback,
  useRef,
  useState,
} from 'react';

import { questionField } from '@/constants/ask';
import { useForm, type UseFormReturn } from '@/hooks/useForm/useForm';

type Question = typeof questionField;

type Send = (question: string) => void;

type Props = {
  question?: string;
  children: ReactNode;
};

type Value = {
  /* Whether the answer island should be mounted: set as soon as someone
     heads for the prompt, so it has loaded before the box opens. */
  isWanted: boolean;
  want: () => void;
  dialogRef: RefObject<HTMLDialogElement | null>;
  form: UseFormReturn<Question>;
  /* Filled by the answer island once it has loaded. Until then the form
     sends itself as a plain GET to /ask, as it does with no script. */
  sendRef: RefObject<Send | null>;
};

const Context = createContext<Value | null>(null);

/* What the answer box's pieces share, so they reach one another through
   React rather than by looking each other up in the document.

   They're spread across the page: the prompt sits in the portrait's info,
   the dialog at the end of the page, and on the dialog's inside the form and
   field are rendered on the server, with only the answer loaded later. A
   provider around all of them is what lets the prompt mount the answer and,
   in a browser without invoker commands, open the dialog.

   Children pass through as they are, so whatever the server rendered inside
   stays server-rendered. */
const Box = ({ question = '', children }: Props) => {
  const [isWanted, setIsWanted] = useState<boolean>(false);
  const want = useCallback((): void => setIsWanted(true), []);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sendRef = useRef<Send>(null);
  const form = useForm<Question>({
    initial: { [questionField]: question } as Record<Question, string>,
  });

  return (
    <Context value={{ isWanted, want, dialogRef, form, sendRef }}>
      {children}
    </Context>
  );
};

const useBox = (): Value => {
  const value = use(Context);

  if (!value) throw new Error('The answer box needs a Box around it.');

  return value;
};

export { Box, useBox };
export type { Props as BoxProps, Send, Value as BoxValue };
