import type { Icon } from '@/components/atoms/Icon/Icon';

/* The questions offered as buttons, and typed out in the home page's prompt.

   A contract with engaging-service: these must match its src/ask/examples.ts
   exactly (case, spacing and a trailing question mark aside). Only those
   answers are cached there, so a button whose text drifts from the list is
   paid for on every click instead of served from the cache. See the contracts
   table in the system CLAUDE.md. */
const examples = [
  'Has Billy led teams? How big were they?',
  'What did Billy do at Pets at Home?',
  'How does the CV PDF get rendered?',
  'Why is there a separate Go worker?',
  'How does Billy use AI agents without trusting them blindly?',
] as const;

/* The service's own limits on a question, trimmed. Kept in step by hand, as
   the contact form's are: a question the browser lets through and the service
   rejects reads as a bug. */
const minQuestion = 3;
const maxQuestion = 300;

const dialogId = 'ask-dialog';
const questionField = 'q';

/* Where a citation may point. The service already drops anything else; this
   is the second line, so a source the model or an indexed page made up can
   never become a link in front of a visitor. */
const citationHosts = ['www.engaging.engineering', 'engaging.engineering'];
const citationRepoPrefix = 'https://github.com/bcwatson22/';

type Outcome =
  | 'idle'
  | 'streaming'
  | 'answered'
  | 'declined'
  | 'invalid'
  | 'limited'
  | 'disabled'
  | 'failed';

type Ended = Exclude<Outcome, 'idle' | 'streaming' | 'answered'>;

/* How each ending that isn't an answer reads, for the shared outcome-summary
   treatment the contact form uses. Declining is the box doing its job, so it
   is a nudge rather than an error; the rest are ours or the moment's. */
const outcomes: Record<Ended, { state: 'warn' | 'bad'; icon: Icon }> = {
  declined: { state: 'warn', icon: 'Lightbulb' },
  invalid: { state: 'warn', icon: 'Warning' },
  limited: { state: 'warn', icon: 'Warning' },
  disabled: { state: 'warn', icon: 'Warning' },
  failed: { state: 'bad', icon: 'Cross' },
};

const messages: Record<Ended, string> = {
  declined:
    'That one is outside what the sources cover. The CV, or a message, might have the answer.',
  invalid: `Questions need to be between ${minQuestion} and ${maxQuestion} characters.`,
  limited:
    'That is a lot of questions in a short time. Please try again a little later.',
  disabled:
    'The answer box is resting at the moment. The CV and the contact page are still here.',
  failed:
    'Oops, something went wrong. Please try again, or have a look at the CV instead.',
};

export {
  citationHosts,
  citationRepoPrefix,
  dialogId,
  examples,
  maxQuestion,
  messages,
  minQuestion,
  outcomes,
  questionField,
};
export type { Ended, Outcome };
