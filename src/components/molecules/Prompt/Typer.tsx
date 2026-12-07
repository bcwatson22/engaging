'use client';

import { useEffect, useState } from 'react';

import { examples } from '@/constants/ask';
import { useMotionPreference } from '@/hooks/useMotionPreference/useMotionPreference';

type Typed = {
  index: number;
  length: number;
};

/* How long a finished question stays before it is deleted, how fast it is
   deleted, and the pause before the next one starts. */
const hold = 2400;
const backspace = 35;
const gap = 450;

/* A person types unevenly: a spread of speeds from key to key, a beat at
   each space, and a longer one after punctuation, where a sentence turns.
   An even rhythm is what made the old version read as a reveal rather than
   as typing. */
const keystroke = (char: string, random: number): number => {
  const base = 45 + random * 90;

  if (/[?.,!]/.test(char)) return base + 250;
  if (char === ' ') return base + 60;

  return base;
};

const full: Typed = { index: 0, length: examples[0].length };

/* Rendered on the server as the first question in full, which is also what
   shows with motion off. Only the browser types: the service's integrity
   check hashes the server's markup, never this, so the typing can't be read
   as the page changing. */
const Typer = () => {
  const [typed, setTyped] = useState<Typed>(full);
  const { isPaused } = useMotionPreference();

  useEffect(() => {
    const isReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (isPaused || isReduced) return;

    /* The first question is already in full, so the first step is the
       deleting, after the same hold any finished question gets. */
    let { index, length } = full;
    let isDeleting = true;
    let timer: ReturnType<typeof setTimeout>;

    const tick = (): void => {
      const question = examples[index];

      if (!isDeleting && length < question.length) {
        length += 1;
        timer = setTimeout(
          tick,
          keystroke(question[length - 1], Math.random()),
        );
      } else if (!isDeleting) {
        isDeleting = true;
        timer = setTimeout(tick, hold);

        return;
      } else if (length > 0) {
        length -= 1;
        timer = setTimeout(tick, backspace);
      } else {
        isDeleting = false;
        index = (index + 1) % examples.length;
        timer = setTimeout(tick, gap);
      }

      setTyped({ index, length });
    };

    timer = setTimeout(tick, hold);

    /* Back to the first question in full, so pausing never leaves half a
       word showing, and resuming starts from a whole one. */
    return () => {
      clearTimeout(timer);
      setTyped(full);
    };
  }, [isPaused]);

  const { index, length } = isPaused ? full : typed;

  return (
    <span className="typed">
      <span>{examples[index].slice(0, length)}</span>
      <span className="caret" />
    </span>
  );
};

export { backspace, gap, hold, keystroke, Typer };
