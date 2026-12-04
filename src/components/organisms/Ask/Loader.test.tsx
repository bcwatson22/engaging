import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Loader, type LoaderProps } from './Loader';

/* The island itself is tested on its own. Here it only has to show that it
   loaded, and with what. */
vi.mock('./Answer', () => ({
  Answer: ({ formId, dialogId }: LoaderProps) => (
    <p>
      Answer for {formId}
      {dialogId && ` in ${dialogId}`}
    </p>
  ),
}));

type SetupOptions = {
  isCommandable: boolean;
};

const setup = (
  options?: Partial<SetupOptions>,
  props?: Partial<LoaderProps>,
) => {
  const setupOptions: SetupOptions = {
    isCommandable: false,
    ...options,
  };
  const setupProps: LoaderProps = {
    formId: 'ask-form',
    dialogId: 'ask-dialog',
    ...props,
  };

  /* jsdom has no invoker commands, so a browser that does is one where the
     prototype says so. */
  if (setupOptions.isCommandable)
    Object.defineProperty(HTMLButtonElement.prototype, 'commandForElement', {
      configurable: true,
      value: null,
    });

  const user = userEvent.setup();
  const rendered = render(
    <>
      <button
        type="button"
        commandfor={setupProps.dialogId}
        command="show-modal"
      >
        Ask about my work
      </button>
      <dialog id={setupProps.dialogId} aria-label="Ask about my work">
        <form id={setupProps.formId}>
          <label htmlFor="ask-field">Your question</label>
          <textarea id="ask-field" name="q" />
        </form>
        <Loader {...setupProps} />
      </dialog>
    </>,
  );

  const dialog = rendered.container.querySelector(
    'dialog',
  ) as HTMLDialogElement;
  const prompt = screen.getByRole('button', { name: 'Ask about my work' });

  return { ...rendered, user, dialog, prompt };
};

describe('Loader', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLButtonElement.prototype, 'commandForElement');
  });

  it('loads the answer straight away on a page with no box to open', async () => {
    setup(undefined, { dialogId: undefined });

    expect(await screen.findByText('Answer for ask-form')).toBeInTheDocument();
  });

  it('loads nothing while the box is shut', () => {
    setup();

    expect(screen.queryByText(/Answer for/)).not.toBeInTheDocument();
  });

  it('loads nothing when the pointer only passes over the prompt', async () => {
    const { user, prompt } = setup();

    await user.hover(prompt);

    expect(screen.queryByText(/Answer for/)).not.toBeInTheDocument();
  });

  it('loads nothing when focus only reaches the prompt', async () => {
    const { user } = setup();

    await user.tab();

    expect(screen.queryByText(/Answer for/)).not.toBeInTheDocument();
  });

  it('loads the answer once the box opens', async () => {
    const { dialog } = setup();

    act(() => dialog.showModal());

    expect(
      await screen.findByText('Answer for ask-form in ask-dialog'),
    ).toBeInTheDocument();
  });

  it('puts focus in the field once the box opens', () => {
    const { dialog } = setup();

    act(() => dialog.showModal());

    expect(
      screen.getByRole('textbox', { name: 'Your question' }),
    ).toHaveFocus();
  });

  it('does nothing as the box closes', () => {
    const { dialog } = setup();

    act(() => dialog.close());

    expect(screen.queryByText(/Answer for/)).not.toBeInTheDocument();
  });

  it('opens the box itself in a browser without invoker commands', async () => {
    const { user, prompt, dialog } = setup();

    await user.click(prompt);

    expect(dialog).toHaveAttribute('open');
  });

  it('leaves opening the box to the browser where it has invoker commands', async () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const { user, prompt } = setup({ isCommandable: true });

    await user.click(prompt);

    expect(showModal).not.toHaveBeenCalled();
  });

  it('loads the answer when the prompt is pressed, either way', async () => {
    const { user, prompt } = setup({ isCommandable: true });

    await user.click(prompt);

    expect(
      await screen.findByText('Answer for ask-form in ask-dialog'),
    ).toBeInTheDocument();
  });

  it('stops listening once gone', async () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const { user, prompt, unmount } = setup();

    unmount();
    document.body.append(prompt);
    await user.click(prompt);
    prompt.remove();

    expect(showModal).not.toHaveBeenCalled();
  });
});
