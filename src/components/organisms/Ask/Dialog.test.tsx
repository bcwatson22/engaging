import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { dialogId } from '@/constants/ask';

import { Box, useBox } from './Box';
import { Dialog } from './Dialog';
import { Field } from './Field';

/* Reports whether the answer has been asked to load. */
const Wanted = () => {
  const { isWanted } = useBox();

  return <output aria-label="Wanted">{String(isWanted)}</output>;
};

/* Stands in for the page's own Escape handlers, such as the portrait's. */
const onKeyDown = vi.fn<(event: KeyboardEvent) => void>();

/* Shaped like Ask's: a heading naming the dialog, a close button first, as
   the browser would focus by itself, then the field. */
const setup = () => {
  const view = render(
    <Box>
      <Dialog labelledBy="heading">
        <h2 id="heading">Ask about my work</h2>
        <button type="button">Close</button>
        <label htmlFor="field">Your question</label>
        <Field id="field" />
      </Dialog>
      <Wanted />
    </Box>,
  );

  const dialog = screen.getByRole('dialog', {
    hidden: true,
  }) as HTMLDialogElement;

  return {
    ...view,
    dialog,
    open: (): void => act(() => dialog.showModal()),
    user: userEvent.setup(),
  };
};

const wanted = () => screen.getByRole('status', { name: 'Wanted' });

describe('Dialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.addEventListener('keydown', onKeyDown);
  });

  afterEach(() => {
    document.removeEventListener('keydown', onKeyDown);
  });

  it('has no detectable WCAG A or AA violations', async () => {
    const { container, open } = setup();

    open();

    await expect(container).toHaveNoViolations();
  });

  it('is named by its heading', () => {
    const { open } = setup();

    open();

    expect(
      screen.getByRole('dialog', { name: 'Ask about my work' }),
    ).toBeVisible();
  });

  /* The id the prompt's invoker command points at. */
  it('is the dialog the prompt opens', () => {
    const { dialog } = setup();

    expect(dialog).toHaveAttribute('id', dialogId);
  });

  it('closes on a click outside it where the browser can', () => {
    const { dialog } = setup();

    expect(dialog).toHaveAttribute('closedby', 'any');
  });

  /* In case the prompt was never hovered or focused, as when the dialog is
     opened some other way. */
  it('wants the answer loaded once open', () => {
    const { open } = setup();

    open();

    expect(wanted()).toHaveTextContent('true');
  });

  /* Rather than the close button, where the browser would put it. */
  it('puts focus in the field once open', () => {
    const { open } = setup();

    open();

    expect(
      screen.getByRole('textbox', { name: 'Your question' }),
    ).toHaveFocus();
  });

  it('leaves focus alone as it closes', () => {
    const { dialog, open } = setup();

    open();
    const close = screen.getByRole('button', { name: 'Close' });
    act(() => close.focus());
    act(() => dialog.close());

    expect(close).toHaveFocus();
  });

  /* The dialog is a bare frame, so a click on it is a click on the
     backdrop. */
  it('closes on a click on the backdrop', async () => {
    const { dialog, open, user } = setup();

    open();
    await user.click(dialog);

    expect(dialog).not.toHaveAttribute('open');
  });

  it('stays open on a click inside it', async () => {
    const { dialog, open, user } = setup();

    open();
    await user.click(
      screen.getByRole('heading', { name: 'Ask about my work' }),
    );

    expect(dialog).toHaveAttribute('open');
  });

  /* The portrait listens for Escape on the document to dismiss its info,
     which would otherwise go too, behind the box. */
  it('keeps Escape from reaching the page behind it', () => {
    const { open } = setup();

    open();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Your question' }), {
      key: 'Escape',
    });

    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it('lets other keys through', () => {
    const { open } = setup();

    open();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Your question' }), {
      key: 'a',
    });

    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('stops listening once gone', () => {
    const { dialog, unmount } = setup();
    const removeEventListener = vi.spyOn(dialog, 'removeEventListener');

    unmount();

    expect(removeEventListener).toHaveBeenCalledTimes(3);
  });
});
