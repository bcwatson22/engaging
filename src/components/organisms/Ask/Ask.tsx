import { Button } from '@/components/atoms/Button/Button';
import { Link } from '@/components/atoms/Link/Link';
import {
  dialogId,
  examples,
  maxQuestion,
  minQuestion,
  questionField,
} from '@/constants/ask';

import { Loader } from './Loader';

type Props = {
  isDialog?: boolean;
  question?: string;
};

const fallbacks: Link[] = [
  { id: 'ask-cv', target: '/cv', text: 'The CV', icon: 'Profile' },
  { id: 'ask-contact', target: '/contact', text: 'Get in touch', icon: 'Send' },
];

/* The answer box, rendered on the server and complete without JavaScript.

   The form is a GET to /ask, so with no script a question lands on that page
   with the field filled in. That page never calls the service on a GET, so a
   crawler following a link cannot spend money; only the island's own submit
   does. Each example is a submit button in the same form, so it sends its
   question with or without a script.

   The same panel is a modal on the home page and sits inline on /ask. */
const Ask = ({ isDialog = false, question = '' }: Props) => {
  const prefix = isDialog ? 'ask-dialog' : 'ask-page';
  const headingId = `${prefix}-heading`;
  const formId = `${prefix}-form`;
  const fieldId = `${prefix}-field`;
  const examplesId = `${prefix}-examples`;

  const panel = (
    <div className="ask-panel">
      <header>
        <h2 id={headingId}>Ask about my work</h2>
        {/* A form of its own with method="dialog", which closes the dialog
            in every browser that has one, with no script. */}
        {isDialog && (
          <form method="dialog">
            <Button icon="Cross" type="submit" className="close">
              Close
            </Button>
          </form>
        )}
      </header>

      <form id={formId} method="get" action="/ask" className="ask-form">
        <label htmlFor={fieldId}>Your question</label>
        {/* Not required: a question from the examples below submits this
            same form, and must not be held up by an empty field. Length is
            checked again before anything is sent. */}
        <textarea
          id={fieldId}
          name={questionField}
          rows={2}
          minLength={minQuestion}
          maxLength={maxQuestion}
          defaultValue={question}
          autoComplete="off"
        />
        <Button icon="Send" type="submit">
          Ask
        </Button>

        <h3 id={examplesId}>Or try one of these</h3>
        <ul aria-labelledby={examplesId} className="examples">
          {examples.map((example) => (
            <li key={example}>
              <Button
                icon="Lightbulb"
                type="submit"
                name={questionField}
                value={example}
              >
                {example}
              </Button>
            </li>
          ))}
        </ul>
      </form>

      <Loader formId={formId} dialogId={isDialog ? dialogId : undefined} />

      <p className="privacy">
        Answers come only from my CV, the site&apos;s READMEs and its pull
        requests, with a link to each source. To find them, your question is
        sent to Upstash, whose embedding model is OpenAI&apos;s, and to
        Anthropic to write the answer. It isn&apos;t stored here.
      </p>

      <nav aria-label="Elsewhere on the site" className="fallbacks">
        <ul>
          {fallbacks.map((link) => (
            <li key={link!.id}>
              <Link link={link} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );

  return isDialog ? (
    <dialog id={dialogId} aria-labelledby={headingId} className="ask-dialog">
      {panel}
    </dialog>
  ) : (
    <section aria-labelledby={headingId} className="ask-inline">
      {panel}
    </section>
  );
};

export { Ask, fallbacks };
export type { Props as AskProps };
