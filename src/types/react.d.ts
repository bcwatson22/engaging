/* Invoker commands open a dialog from a button with no script, and are
   Baseline, and closedby gives a dialog light dismiss, but React's types
   don't list either yet. React passes unknown
   lower-case attributes through to the DOM as they are, so declaring them is
   all that's needed. Remove this once @types/react has them. */
import 'react';

declare module 'react' {
  interface ButtonHTMLAttributes<T> {
    command?: 'show-modal' | 'close' | 'request-close';
    commandfor?: string;
  }

  interface DialogHTMLAttributes<T> {
    closedby?: 'any' | 'closerequest' | 'none';
  }
}
