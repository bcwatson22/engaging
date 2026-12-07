'use client';

import { Icon } from '@/components/atoms/Icon/Icon';
import { useBox } from '@/components/organisms/Ask/Box';
import { dialogId } from '@/constants/ask';

import { Typer } from './Typer';

/* Looks like a search field and is a button: the command palette pattern.

   A real field would have to open the dialog when it took focus or when
   someone typed into it, and both are a change of context nobody asked for
   (WCAG 3.2.1 and 3.2.2). A button opens it only when pressed, which for a
   mouse or a finger is the same moment as focusing it anyway. For the same
   reason it doesn't open on hover: a modal that appeared as the pointer
   crossed the portrait would take the page away from someone who only meant
   to read it.

   Hover and focus do start loading what the box needs, so it has arrived by
   the time the box opens. Opening is an invoker command, so it needs no
   script; in a browser that predates them, the press opens it here. */
const Prompt = () => {
  const { want, dialogRef } = useBox();

  const open = (): void => {
    want();

    if (!('commandForElement' in HTMLButtonElement.prototype))
      dialogRef.current?.showModal();
  };

  return (
    <button
      type="button"
      className="prompt"
      aria-haspopup="dialog"
      commandfor={dialogId}
      command="show-modal"
      onPointerEnter={want}
      onFocus={want}
      onClick={open}
    >
      <span className="sr-only">Ask about my work</span>
      <span className="prompt-field" aria-hidden>
        <Icon icon="Search" className="mark" />
        <Typer />
      </span>
    </button>
  );
};

export { Prompt };
