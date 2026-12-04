import { render, screen } from '@testing-library/react';

import { dialogId, examples } from '@/constants/ask';

import { Prompt } from './Prompt';

const setup = () => render(<Prompt />);

const prompt = () => screen.getByRole('button', { name: 'Ask about my work' });

describe('Prompt', () => {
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

  /* The typing steps once a character, so each needs its own length. */
  it.each(examples.map((example, index) => [example, index]))(
    'types out "%s" in its turn',
    (example, index) => {
      const { container } = setup();

      const typed =
        container.querySelectorAll<HTMLSpanElement>('.typed > span')[index];

      expect(typed).toHaveTextContent(example);
      expect(typed.style.getPropertyValue('--i')).toBe(String(index));
      expect(typed.style.getPropertyValue('--chars')).toBe(
        String(example.length),
      );
    },
  );
});
