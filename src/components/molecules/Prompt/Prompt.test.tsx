import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Box, useBox } from '@/components/organisms/Ask/Box';
import { dialogId, examples } from '@/constants/ask';

import { Prompt } from './Prompt';

type Options = {
  hasInvokers?: boolean;
};

/* Stands in for the box: the dialog the prompt opens, and whether the
   answer has been asked to load. */
const Target = () => {
  const { isWanted, dialogRef } = useBox();

  return (
    <>
      <output aria-label="Wanted">{String(isWanted)}</output>
      <dialog ref={dialogRef} aria-label="The box" />
    </>
  );
};

const setup = ({ hasInvokers = false }: Options = {}) => {
  /* jsdom has no invoker commands, so a browser that has them is one where
     the prototype says so. */
  if (hasInvokers)
    Object.defineProperty(HTMLButtonElement.prototype, 'commandForElement', {
      configurable: true,
      value: null,
    });

  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');

  return {
    ...render(
      <Box>
        <Prompt />
        <Target />
      </Box>,
    ),
    showModal,
    user: userEvent.setup(),
  };
};

const prompt = () => screen.getByRole('button', { name: 'Ask about my work' });

const wanted = () => screen.getByRole('status', { name: 'Wanted' });

describe('Prompt', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLButtonElement.prototype, 'commandForElement');
  });

  it('has no detectable WCAG A or AA violations', async () => {
    const { container } = setup();

    await expect(container).toHaveNoViolations();
  });

  it('says that it opens a dialog', () => {
    setup();

    expect(prompt()).toHaveAttribute('aria-haspopup', 'dialog');
  });

  /* Invoker commands, so the box opens with no script at all. */
  it('opens the answer box by itself', () => {
    setup();

    expect(prompt()).toHaveAttribute('commandfor', dialogId);
    expect(prompt()).toHaveAttribute('command', 'show-modal');
  });

  it('is named for what it does, not for the example showing', () => {
    setup();

    expect(prompt()).toHaveAccessibleName('Ask about my work');
  });

  /* The server's markup is what the integrity check hashes and the splash
     screens capture, so it holds one question that never changes. */
  it('renders the first question in full', () => {
    const { container } = setup();

    expect(container.querySelector('.typed')).toHaveTextContent(examples[0]);
  });

  it('wants nothing loaded until someone heads for it', () => {
    setup();

    expect(wanted()).toHaveTextContent('false');
  });

  /* So the answer has arrived by the time the box opens. */
  it('wants the answer loaded as the pointer reaches it', async () => {
    const { user } = setup();

    await user.hover(prompt());

    expect(wanted()).toHaveTextContent('true');
  });

  it('wants the answer loaded as it takes focus', async () => {
    const { user } = setup();

    await user.tab();

    expect(wanted()).toHaveTextContent('true');
  });

  it('opens the box itself where the browser has no invoker commands', async () => {
    const { user, showModal } = setup();

    await user.click(prompt());

    expect(showModal).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'The box' })).toBeVisible();
  });

  it('leaves opening to the browser where it has invoker commands', async () => {
    const { user, showModal } = setup({ hasInvokers: true });

    await user.click(prompt());

    expect(showModal).not.toHaveBeenCalled();
  });
});
