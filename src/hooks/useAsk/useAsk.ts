'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

import {
  citationHosts,
  citationRepoPrefix,
  maxQuestion,
  minQuestion,
  type Outcome,
  questionField,
} from '@/constants/ask';
import { sendAsk } from '@/data/functions/sendAsk';

type Citation = { title: string; url: string };

type Params = {
  formId: string;
  dialogId?: string;
};

type Return = {
  outcome: Outcome;
  question: string;
  text: string;
  citations: Citation[];
  headingRef: RefObject<HTMLHeadingElement | null>;
};

/* A citation becomes a link only if it points at this site or at Billy's
   repositories. The service checks this too; this is the second line. */
const isAllowed = (url: string): boolean => {
  try {
    const { protocol, hostname } = new URL(url);

    return (
      protocol === 'https:' &&
      (citationHosts.includes(hostname) || url.startsWith(citationRepoPrefix))
    );
  } catch {
    return false;
  }
};

/* The form is rendered on the server, so it works with no JS at all: it is a
   GET to /ask. This hook takes it over once the island has loaded, rather
   than the island rendering a form of its own, so nothing on the page moves
   when the script arrives. */
const useAsk = ({ formId, dialogId }: Params): Return => {
  const [outcome, setOutcome] = useState<Outcome>('idle');
  const [question, setQuestion] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);

  /* One conversation slot: asking again aborts whatever is still streaming,
     so two answers never interleave and only one is being paid for. */
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement;
    const dialog = dialogId ? document.getElementById(dialogId) : null;
    /* By element rather than by name: the example buttons share the field's
       name, so namedItem would hand back a list of all of them. */
    const field = form.querySelector('textarea') as HTMLTextAreaElement;

    const stop = (): void => controllerRef.current?.abort();

    const ask = async (asked: string): Promise<void> => {
      stop();

      const controller = new AbortController();

      controllerRef.current = controller;
      setQuestion(asked);
      setText('');
      setCitations([]);

      if (asked.length < minQuestion || asked.length > maxQuestion) {
        setOutcome('invalid');

        return;
      }

      setOutcome('streaming');

      /* After submit rather than after the answer, so a screen reader starts
         at the answer's heading and hears it arrive, rather than sitting on
         the button that sent it. */
      headingRef.current?.focus();

      const result = await sendAsk(asked, controller.signal);

      if (controller.signal.aborted) return;

      if (result.outcome !== 'streaming') {
        setOutcome(result.outcome);

        return;
      }

      let cited = 0;

      for await (const event of result.events) {
        if (controller.signal.aborted) return;

        if (event.type === 'delta') setText((before) => before + event.text);

        if (event.type === 'citation' && isAllowed(event.url)) {
          cited += 1;
          setCitations((before) =>
            before.some(({ url }) => url === event.url)
              ? before
              : [...before, { title: event.title, url: event.url }],
          );
        }

        if (event.type === 'reset') {
          cited = 0;
          setText('');
          setCitations([]);
        }

        /* An answer the box declined cites nothing: it had no source for it.
           That is worth showing differently, with the way on to the CV and
           the contact page, rather than as an answer that happens to be
           short. */
        if (event.type === 'done') setOutcome(cited ? 'answered' : 'declined');

        if (event.type === 'error') setOutcome('failed');
      }
    };

    const onSubmit = (event: SubmitEvent): void => {
      event.preventDefault();

      /* An example button carries its own question under the same name as
         the field, so FormData would hold both and return the field's first.
         The button that sent the form says which one was meant. */
      const { submitter } = event;
      const isExample =
        submitter instanceof HTMLButtonElement &&
        submitter.name === questionField;

      void ask((isExample ? submitter.value : field.value).trim());
    };

    /* Enter sends, as it does in a search box; Shift+Enter still makes a new
       line for the rare question that needs one. */
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;

      event.preventDefault();
      form.requestSubmit();
    };

    /* Closing the box stops the answer, so generation stops costing money
       for something nobody is reading. Half an answer is no use on reopening,
       so one cut off this way is cleared rather than left looking busy. */
    const onClose = (): void => {
      stop();
      setOutcome((before) => (before === 'streaming' ? 'idle' : before));
    };

    form.addEventListener('submit', onSubmit);
    field.addEventListener('keydown', onKeyDown);
    dialog?.addEventListener('close', onClose);

    return () => {
      stop();
      form.removeEventListener('submit', onSubmit);
      field.removeEventListener('keydown', onKeyDown);
      dialog?.removeEventListener('close', onClose);
    };
  }, [formId, dialogId]);

  return { outcome, question, text, citations, headingRef };
};

export { isAllowed, useAsk };
export type { Citation, Params as UseAskParams, Return as UseAskReturn };
