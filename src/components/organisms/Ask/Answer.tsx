'use client';

import { useId } from 'react';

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
import { useAsk, type UseAskParams } from '@/hooks/useAsk/useAsk';

type Props = UseAskParams;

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

/* The part of the answer box that needs JavaScript: sending the question and
   showing the answer as it streams. Loaded on demand by Loader, so none of
   this is in the home page's first load. */
const Answer = ({ formId, dialogId }: Props) => {
  const headingId = useId();
  const sourcesId = useId();
  const { outcome, question, text, citations, headingRef } = useAsk({
    formId,
    dialogId,
  });

  const isShown = outcome !== 'idle';
  const isStreaming = outcome === 'streaming';

  return (
    <>
      <section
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
        </div>
      </section>

      <output className="sr-only">
        {announcementFor(outcome, citations.length)}
      </output>
    </>
  );
};

export { Answer, announcementFor };
export type { Props as AnswerProps };
