'use client';

import { useEffect, useId, useLayoutEffect, useRef } from 'react';

import { Icon } from '@/components/atoms/Icon/Icon';
import { Link } from '@/components/atoms/Link/Link';
import { Prose } from '@/components/atoms/Prose/Prose';
import { SkeletonLine } from '@/components/atoms/Skeleton/Skeleton';
import {
  citationRepoPrefix,
  type Ended,
  messages,
  type Outcome,
  outcomes,
} from '@/constants/ask';
import { useAsk } from '@/hooks/useAsk/useAsk';

const isEnded = (outcome: Outcome): outcome is Ended => outcome in outcomes;

/* Said once, when the answer has finished, through a status message of its
   own. The streaming text is not a live region: a screen reader would read it
   in fragments as each piece arrived. */
const announcementFor = (outcome: Outcome, sources: number): string => {
  if (outcome === 'streaming') return 'Finding an answer…';
  if (outcome === 'answered')
    return `Answer ready, ${sources} ${sources === 1 ? 'source' : 'sources'}.`;
  if (isEnded(outcome)) return messages[outcome];

  return '';
};

/* The same two conditions as the motion-off variant: the system setting, and
   the page's own pause. */
const isMotionOff = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  document.documentElement.dataset.motion === 'paused';

/* On a phone the form and the examples fill the sheet, so the answer opened
   below the fold and a submit looked as if it had done nothing. Its question
   is scrolled up instead, towards the top as far as what's under it allows,
   with the text streaming in below.

   Only once the answer has finished opening: a scroll is measured where it
   starts, and begun while the answer is still collapsed there is nothing
   under the heading yet, so it stops short. Asked again with the answer
   already open, nothing is animating and it scrolls straight away. */
const bringIntoView = async (
  section: HTMLElement,
  heading: HTMLElement,
): Promise<void> => {
  await Promise.allSettled(
    section.getAnimations().map(({ finished }) => finished),
  );

  heading.scrollIntoView({
    block: 'start',
    behavior: isMotionOff() ? 'instant' : 'smooth',
  });
};

/* The bottom of what can be seen around an element: the edge of whatever
   scrolls it, as the dialog's panel does, or else the window's. */
const visibleBottomOf = (element: HTMLElement): number => {
  for (
    let parent = element.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY))
      return parent.getBoundingClientRect().bottom;
  }

  return window.innerHeight;
};

/* The part of the answer box that needs JavaScript: sending the question and
   showing the answer as it streams. Loaded on demand by Loader, so none of
   this is in the home page's first load. */
const Answer = () => {
  const headingId = useId();
  const sourcesId = useId();
  const { outcome, question, text, citations, headingRef } = useAsk();
  const sectionRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  /* How far down the answer its end sat at the last update. */
  const heightRef = useRef<number>(0);

  const isShown = outcome !== 'idle';
  const isStreaming = outcome === 'streaming';

  /* Keyed on the question too, so asking something else mid-answer brings
     the new one into view. Not cancelled when the answer ends: a cached one
     can finish before the answer has opened, and still wants showing. */
  useEffect(() => {
    if (isStreaming)
      void bringIntoView(sectionRef.current!, headingRef.current!);
  }, [isStreaming, question, headingRef]);

  /* The answer streams in faster than it can be read on a phone, and its
     newest words landed below the fold. So while the end of the answer is on
     screen, it is kept there as each piece arrives, as a chat does. Scrolling
     back up to reread leaves the end behind, and the answer stops following
     until it is scrolled back down to.

     Whether the end was on screen is worked out on each update, from how far
     below the visible edge it now sits less how far the new text pushed it.
     An observer watching it lagged behind: a piece of text arriving between a
     scroll and the observer's next report pulled the answer back down, out
     from under a finger still dragging it up.

     Before paint, so the end never shows out of place. Instant even with
     motion on: a smooth scroll restarted for every piece of text would trail
     behind it. */
  useLayoutEffect(() => {
    const end = endRef.current!;
    const pushed = end.offsetTop - heightRef.current;
    const below = end.getBoundingClientRect().bottom - visibleBottomOf(end);

    heightRef.current = end.offsetTop;

    if (below - pushed <= 0)
      end.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [text, citations, outcome]);

  return (
    <>
      <section
        ref={sectionRef}
        aria-labelledby={headingId}
        className="answer reveal"
        data-shown={isShown}
        aria-hidden={!isShown || undefined}
      >
        <div>
          <h3 id={headingId} ref={headingRef} tabIndex={-1}>
            {question}
          </h3>

          <div aria-busy={isStreaming}>
            {isStreaming && !text && (
              <div className="thinking" aria-hidden>
                <SkeletonLine className="w-full" />
                <SkeletonLine className="w-4/5" />
                <SkeletonLine className="w-3/5" />
              </div>
            )}
            {text && <Prose text={text} />}
          </div>

          {citations.length > 0 && (
            <>
              <h4 id={sourcesId}>Sources</h4>
              <ul aria-labelledby={sourcesId} className="sources">
                {citations.map(({ title, url }) => (
                  <li key={url}>
                    <Link
                      link={{
                        target: url,
                        text: title,
                        icon: url.startsWith(citationRepoPrefix)
                          ? 'Repo'
                          : 'Document',
                        newTab: true,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}

          {isEnded(outcome) && (
            <p className="outcome" data-state={outcomes[outcome].state}>
              <Icon icon={outcomes[outcome].icon} className="mark" />
              <span>{messages[outcome]}</span>
            </p>
          )}

          <span ref={endRef} className="end" />
        </div>
      </section>

      <output className="sr-only">
        {announcementFor(outcome, citations.length)}
      </output>
    </>
  );
};

export { Answer, announcementFor };
