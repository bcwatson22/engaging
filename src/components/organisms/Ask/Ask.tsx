import { Button } from '@/components/atoms/Button/Button';
import { Link } from '@/components/atoms/Link/Link';
import { examples, questionField } from '@/constants/ask';

import { Dialog } from './Dialog';
import { Field } from './Field';
import { Form } from './Form';
import { Loader } from './Loader';

type Props = {
  isDialog?: boolean;
};

/* The service's README, where the retrieval, the prompt and the evals are
   written up. */
const builtWith: Link = {
  id: 'ask-built-with',
  target: 'https://github.com/bcwatson22/engaging-service#ask-about-my-work',
  text: `How it's built`,
  icon: 'Repo',
  newTab: true,
};

const fallbacks: Link[] = [
  { id: 'ask-cv', target: '/cv', text: 'CV', icon: 'Profile' },
  { id: 'ask-contact', target: '/contact', text: 'Get in touch', icon: 'Send' },
];

type Ids = {
  heading: string;
  field: string;
  examples: string;
};

type PanelProps = Required<Props> & {
  ids: Ids;
};

/* The contents, the same in both places. Ask owns the ids, so the dialog or
   section it labels with the heading can't drift from the heading itself. */
const Panel = ({ isDialog, ids }: PanelProps) => (
  <div className="panel">
    <header>
      <h2 id={ids.heading}>Ask about my work</h2>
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

    {/* Who might read this is as much the point as what it answers, so it
        says plainly what the box is and how it stays honest. */}
    <div className="intro">
      <p>
        This feature uses retrieval-augmented generation (RAG) to answer
        questions about Engaging Engineering&apos;s work. A vector search
        matches your question against Billy&apos;s CV, the READMEs of this
        site&apos;s three repos and their pull requests. Claude then answers
        from only what was found, with a link to each source, and says so when
        the answer isn&apos;t there. An eval suite checks that its answers stay
        faithful to their sources, both to hold their quality and as an extra
        guardrail.
      </p>
      <Link link={builtWith} />
    </div>

    <Form>
      <label htmlFor={ids.field}>Your question</label>
      <Field id={ids.field} />
      <Button icon="Send" type="submit">
        Ask
      </Button>

      <h3 id={ids.examples}>Or try one of these</h3>
      <ul aria-labelledby={ids.examples} className="examples">
        {examples.map((example) => (
          <li key={example}>
            <Button
              icon="Question"
              type="submit"
              name={questionField}
              value={example}
            >
              {example}
            </Button>
          </li>
        ))}
      </ul>
    </Form>

    <Loader isEager={!isDialog} />

    <p className="privacy">
      To find an answer, your question is sent to Upstash Vector, a vector
      database whose embedding model is OpenAI&apos;s, and to Anthropic to write
      it. It isn&apos;t stored here.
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

/* The answer box, rendered on the server and complete without JavaScript.

   The form is a GET to /ask, so with no script a question lands on that page
   with the field filled in. That page never calls the service on a GET, so a
   crawler following a link cannot spend money; only the island's own submit
   does. Each example is a submit button in the same form, so it sends its
   question with or without a script.

   The same panel is a modal on the home page and sits inline on /ask. Either
   way it needs a Box around it, which on the home page also takes in the
   prompt that opens it. */
const Ask = ({ isDialog = false }: Props) => {
  const prefix = isDialog ? 'ask-dialog' : 'ask-page';
  const ids: Ids = {
    heading: `${prefix}-heading`,
    field: `${prefix}-field`,
    examples: `${prefix}-examples`,
  };

  return isDialog ? (
    <Dialog labelledBy={ids.heading}>
      <Panel isDialog={isDialog} ids={ids} />
    </Dialog>
  ) : (
    <section aria-labelledby={ids.heading} className="ask-inline">
      <Panel isDialog={isDialog} ids={ids} />
    </section>
  );
};

export { Ask, builtWith, fallbacks };
export type { Props as AskProps };
