import type { CSSProperties } from 'react';

import { Icon } from '@/components/atoms/Icon/Icon';
import { dialogId, examples } from '@/constants/ask';

type Typed = CSSProperties & { '--i': number; '--chars': number };

/* Looks like a search field and is a button: the command palette pattern.

   A real field would have to open the dialog when it took focus or when
   someone typed into it, and both are a change of context nobody asked for
   (WCAG 3.2.1 and 3.2.2). A button opens it only when pressed, which for a
   mouse or a finger is the same moment as focusing it anyway.

   It opens the dialog with an invoker command, so no script is needed. The
   answer box's Loader opens it by hand in a browser that predates them.

   The examples are typed out in turn by CSS alone, from markup that never
   changes. Picking one per request would change the home page's text, which
   the service's integrity check would read as drift and re-render the splash
   screens for. */
const Prompt = () => (
  <button
    type="button"
    className="prompt"
    aria-haspopup="dialog"
    commandfor={dialogId}
    command="show-modal"
  >
    <span className="sr-only">Ask about my work</span>
    <span className="prompt-field" aria-hidden>
      <Icon icon="Search" className="mark" />
      <span className="typed">
        {examples.map((example, index) => (
          <span
            key={example}
            style={{ '--i': index, '--chars': example.length } as Typed}
          >
            {example}
          </span>
        ))}
      </span>
    </span>
  </button>
);

export { Prompt };
