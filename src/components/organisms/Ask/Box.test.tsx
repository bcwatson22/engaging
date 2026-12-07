import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { questionField } from '@/constants/ask';

import { Box, type BoxProps, useBox } from './Box';

/* Shows what the Box shares, and asks for the answer the way the prompt
   does. */
const Reader = () => {
  const { isWanted, want, form } = useBox();

  return (
    <>
      <output aria-label="Wanted">{String(isWanted)}</output>
      <output aria-label="Question">{form.values[questionField]}</output>
      <button type="button" onClick={want}>
        Head for the prompt
      </button>
    </>
  );
};

const setup = (props?: Partial<BoxProps>) => ({
  ...render(
    <Box {...props}>
      <Reader />
    </Box>,
  ),
  user: userEvent.setup(),
});

describe('Box', () => {
  it('wants nothing loaded at first', () => {
    setup();

    expect(screen.getByRole('status', { name: 'Wanted' })).toHaveTextContent(
      'false',
    );
  });

  it('wants the answer loaded once asked', async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole('button', { name: 'Head for the prompt' }),
    );

    expect(screen.getByRole('status', { name: 'Wanted' })).toHaveTextContent(
      'true',
    );
  });

  it('starts the question empty', () => {
    setup();

    expect(
      screen.getByRole('status', { name: 'Question' }),
    ).toBeEmptyDOMElement();
  });

  /* From the address, on the /ask page. */
  it('starts the question with the one it was given', () => {
    setup({ question: 'What does the Go worker render?' });

    expect(screen.getByRole('status', { name: 'Question' })).toHaveTextContent(
      'What does the Go worker render?',
    );
  });

  /* A piece of the box rendered outside one would quietly do nothing. */
  it('says so when a piece of the box has none around it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Reader />)).toThrow(
      'The answer box needs a Box around it.',
    );
  });
});
