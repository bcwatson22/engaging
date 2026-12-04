'use client';

import { lazy, Suspense, useEffect, useState } from 'react';

const load = () => import('./Answer');

const Answer = lazy(() => load().then(({ Answer }) => ({ default: Answer })));

type Props = {
  formId: string;
  dialogId?: string;
};

/* The only script the answer box adds to the home page's first load: a few
   listeners, and the import of the rest. The answer island is fetched when
   the box opens, and warmed a moment earlier when the pointer or focus
   reaches the prompt, so it is usually there before the first key is typed.

   On the /ask page there is no dialog to wait for: the form is already on
   screen, so the island loads straight away. */
const Loader = ({ formId, dialogId }: Props) => {
  const [isLoaded, setIsLoaded] = useState<boolean>(!dialogId);

  useEffect(() => {
    if (!dialogId) return;

    const dialog = document.getElementById(dialogId) as HTMLDialogElement;
    const form = document.getElementById(formId) as HTMLFormElement;
    const prompts = document.querySelectorAll<HTMLButtonElement>(
      `[commandfor="${dialogId}"]`,
    );

    const warm = (): void => void load();

    /* Invoker commands open the dialog with no script at all, and are
       Baseline. Where a browser predates them, the prompt opens it here
       instead, once this has loaded. */
    const isCommandable = 'commandForElement' in HTMLButtonElement.prototype;

    const open = (): void => {
      if (!isCommandable) dialog.showModal();
      setIsLoaded(true);
    };

    /* Into the field rather than onto the close button, which is first in
       the dialog and where the browser would put focus by itself. Done here
       rather than with autofocus, which would also move focus on the /ask
       page, where nobody asked for it. */
    const onToggle = (event: Event): void => {
      if ((event as ToggleEvent).newState !== 'open') return;

      setIsLoaded(true);
      (form.querySelector('textarea') as HTMLTextAreaElement).focus();
    };

    dialog.addEventListener('toggle', onToggle);

    for (const prompt of prompts) {
      prompt.addEventListener('pointerenter', warm);
      prompt.addEventListener('focus', warm);
      prompt.addEventListener('click', open);
    }

    return () => {
      dialog.removeEventListener('toggle', onToggle);

      for (const prompt of prompts) {
        prompt.removeEventListener('pointerenter', warm);
        prompt.removeEventListener('focus', warm);
        prompt.removeEventListener('click', open);
      }
    };
  }, [formId, dialogId]);

  return isLoaded ? (
    <Suspense>
      <Answer formId={formId} dialogId={dialogId} />
    </Suspense>
  ) : null;
};

export { Loader };
export type { Props as LoaderProps };
