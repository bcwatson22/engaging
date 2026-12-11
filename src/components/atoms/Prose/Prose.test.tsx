import { render, screen } from '@testing-library/react';

import { Prose, type ProseProps } from './Prose';

const answer = `He led squads at Pets at Home.

- **Squads:** three of six
- **Engineers:** 15, as \`Principal Product Engineer\`

See the [CV](https://evil.example) for more.`;

/* Markup an answer could carry if a source or the model were tricked into
   writing it. Shown as typed, it can't load or run anything. */
const injected = '<img src=x onerror=alert(1)>';

/* Mid-stream, a bold mark has arrived without its closing pair. */
const unclosed = 'He led **fifteen';

const emptyMarks = 'Stars **** and ticks ``';

const setup = (props?: Partial<ProseProps>) =>
  render(<Prose text={answer} {...props} />);

describe('Prose', () => {
  it('has no detectable WCAG AA violations', async () => {
    const { container } = setup();

    await expect(container).toHaveNoViolations();
  });

  it('renders each paragraph', () => {
    setup();

    expect(screen.getByText('He led squads at Pets at Home.')).toBeVisible();
  });

  it('renders a run of bullets as a list', () => {
    setup();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders numbered lines as a list too', () => {
    setup({ text: '1. First\n2. Second' });

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('marks bold text as strong', () => {
    setup();

    expect(screen.getByText('Squads:').tagName).toBe('STRONG');
  });

  it('marks inline code', () => {
    setup();

    expect(screen.getByText('Principal Product Engineer').tagName).toBe('CODE');
  });

  /* The whole point: an answer can never put a link in front of a visitor. */
  it('renders a Markdown link as plain text, not a link', () => {
    setup();

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(
      screen.getByText(/\[CV\]\(https:\/\/evil\.example\)/),
    ).toBeInTheDocument();
  });

  it('renders HTML in an answer as text', () => {
    setup({ text: injected });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(injected)).toBeVisible();
  });

  it('joins a paragraph’s lines with a space', () => {
    setup({ text: 'One line\nand the next' });

    expect(screen.getByText('One line and the next')).toBeVisible();
  });

  it('renders an unclosed mark as it stands', () => {
    setup({ text: unclosed });

    expect(screen.getByText(unclosed)).toBeVisible();
  });

  it('leaves empty marks as text', () => {
    setup({ text: emptyMarks });

    expect(screen.getByText(emptyMarks)).toBeVisible();
  });

  it('renders nothing for an empty answer', () => {
    const { container } = setup({ text: '\n\n' });

    expect(container.querySelector('.prose')).toBeEmptyDOMElement();
  });

  it('takes extra classes', () => {
    const { container } = setup({ className: 'answer' });

    expect(container.querySelector('.prose')).toHaveClass('answer');
  });
});
