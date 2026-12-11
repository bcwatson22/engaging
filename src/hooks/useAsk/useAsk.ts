'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

import { useBox } from '@/components/organisms/Ask/Box';
import {
  citationHosts,
  citationRepoPrefix,
  maxQuestion,
  minQuestion,
  type Outcome,
} from '@/constants/ask';
import { sendAsk } from '@/data/functions/sendAsk';

type Citation = { title: string; url: string };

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
   GET to /ask. This hook takes its submits over once the island has loaded,
   by handing the Box something to send them to, rather than the island
   rendering a form of its own, so nothing on the page moves when the script
   arrives. */
const useAsk = (): Return => {
  const { sendRef } = useBox();
  const [outcome, setOutcome] = useState<Outcome>('idle');
  const [question, setQuestion] = useState<string>('');
  const [text, setText] = useState<string>('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);

  /* One conversation slot: asking again aborts whatever is still streaming,
     so two answers never interleave and only one is being paid for.

     Closing the box does not: one click outside it is enough to close it, and
     an answer already started costs no more to finish than to throw away. It
     carries on out of sight and is there, finished, when the box reopens.
     Only leaving the page stops it. */
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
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
         the button that sent it.

         Without scrolling: the answer hasn't opened yet, so a scroll from
         here stops short of it. Answer brings it into view once it has. */
      headingRef.current?.focus({ preventScroll: true });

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

    sendRef.current = (asked: string): void => void ask(asked);

    return () => {
      stop();
      sendRef.current = null;
    };
  }, [sendRef]);

  return { outcome, question, text, citations, headingRef };
};

export { isAllowed, useAsk };
export type { Citation, Return as UseAskReturn };
