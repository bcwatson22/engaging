import { cleanup, render, screen } from '@testing-library/react';

import { Markdown } from './Markdown';

const setup = (props?: Partial<Markdown>) =>
  render(
    <Markdown {...props}>{props?.children ?? `Some **bold** copy.`}</Markdown>,
  );

describe('Markdown', () => {
  beforeEach(() => {
    cleanup();
  });

  it(`renders the copy as markup`, () => {
    setup();

    expect(screen.getByText('bold').tagName).toBe('STRONG');
  });

  it(`renders a link to one of the site's pages in the same tab`, () => {
    setup({ children: `[Ask about my work](/ask) any time.` });

    const link = screen.getByRole('link', { name: 'Ask about my work' });

    expect(link).toHaveAttribute('href', '/ask');
    expect(link).toHaveClass('link', 'inline-link');
    expect(link).not.toHaveAttribute('target');
  });

  it(`renders a link elsewhere in a new tab`, () => {
    setup({ children: `[GitHub](https://github.com/bcwatson22)` });

    const link = screen.getByRole('link', {
      /* jsdom drops the space before the hidden note, which a browser keeps. */
      name: /^GitHub\s?\(opens in new tab\)$/,
    });

    expect(link).toHaveAttribute('href', 'https://github.com/bcwatson22');
    expect(link).toHaveClass('link', 'inline-link');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
