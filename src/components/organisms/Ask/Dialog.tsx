'use client';

import { type ReactNode, useEffect } from 'react';

import { dialogId, questionField } from '@/constants/ask';

import { useBox } from './Box';

type Props = {
  labelledBy: string;
  children: ReactNode;
};

/* The answer box's dialog. Its contents are rendered on the server and
   passed through; this adds only what needs a script.

   The listeners go on through the ref rather than as React props. React
   attaches `toggle` to a dialog it creates but not to one it hydrates, so an
   onToggle here would never fire. Click and keydown follow it so the three
   live together, and because jsx-a11y treats a dialog as a non-interactive
   element that shouldn't take handlers of its own. */
const Dialog = ({ labelledBy, children }: Props) => {
  const { want, dialogRef, form } = useBox();
  const { control } = form;

  useEffect(() => {
    /* Asserted rather than guarded: the dialog is rendered right here. */
    const dialog = dialogRef.current!;

    /* Into the field rather than onto the close button, which is first in
       the dialog and where the browser would put focus by itself. Done here
       rather than with autofocus, which would also move focus on the /ask
       page, where nobody asked for it. */
    const onToggle = (event: Event): void => {
      if ((event as ToggleEvent).newState !== 'open') return;

      want();
      control(questionField)?.focus();
    };

    /* A click outside closes it, for browsers without closedby="any". The
       dialog is a bare frame, its border and scrolling on the panel inside,
       so a click whose target is the dialog itself can only have landed on
       the backdrop. */
    const onClick = ({ target }: MouseEvent): void => {
      if (target === dialog) dialog.close();
    };

    /* Escape closes the dialog, which the browser does by itself. Kept from
       reaching the page's own Escape handlers, such as the portrait's, which
       would otherwise dismiss what is behind the box as well. */
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') event.stopPropagation();
    };

    dialog.addEventListener('toggle', onToggle);
    dialog.addEventListener('click', onClick);
    dialog.addEventListener('keydown', onKeyDown);

    return () => {
      dialog.removeEventListener('toggle', onToggle);
      dialog.removeEventListener('click', onClick);
      dialog.removeEventListener('keydown', onKeyDown);
    };
  }, [dialogRef, want, control]);

  /* closedby="any" closes it on a click outside, natively and with no
     script, where the browser supports it. */
  return (
    <dialog
      ref={dialogRef}
      id={dialogId}
      aria-labelledby={labelledBy}
      className="ask-dialog"
      closedby="any"
    >
      {children}
    </dialog>
  );
};

export { Dialog };
export type { Props as DialogProps };
