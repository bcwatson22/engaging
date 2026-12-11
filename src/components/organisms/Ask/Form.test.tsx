import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';

import { examples, questionField } from '@/constants/ask';

import { Box, type Send, useBox } from './Box';
import { Field } from './Field';
import { Form } from './Form';

type Options = {
  isLoaded: boolean;
};

/* Records whether the GET would have gone ahead, and stops jsdom attempting
   it, which it reports as not implemented. */
const leaves = vi.fn<(isLeaving: boolean) => void>();

const onSubmit = (event: SubmitEvent): void => {
  leaves(!event.defaultPrevented);
  event.preventDefault();
};

/* Stands in for the answer island, which hands the Box its send once it
   has loaded. */
const Island = ({ send }: { send: Send }) => {
  const { sendRef } = useBox();

  useEffect(() => {
    sendRef.current = send;
  }, [sendRef, send]);

  return null;
};

/* Shaped like Ask's: the field, the Ask button, and an example carrying its
   question under the field's name. */
const setup = (options?: Partial<Options>) => {
  const { isLoaded }: Options = { isLoaded: true, ...options };
  const send = vi.fn<Send>();

  render(
    <Box>
      <Form>
        <label htmlFor="field">Your question</label>
        <Field id="field" />
        <button type="submit">Ask</button>
        <button type="submit" name={questionField} value={examples[0]}>
          {examples[0]}
        </button>
      </Form>
      {isLoaded && <Island send={send} />}
    </Box>,
  );

  return { send, user: userEvent.setup() };
};

const field = () => screen.getByRole('textbox', { name: 'Your question' });

describe('Form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.addEventListener('submit', onSubmit);
  });

  afterEach(() => {
    document.removeEventListener('submit', onSubmit);
  });

  /* Complete without JavaScript: a GET to /ask, which fills the field
     there. */
  it('sends the question to the ask page', () => {
    setup();

    const form = field().closest('form');

    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', '/ask');
  });

  /* A question sent in the moment before the island arrives still goes
     somewhere. */
  it('lets the form go to the ask page until the answer has loaded', async () => {
    const { user } = setup({ isLoaded: false });

    await user.click(screen.getByRole('button', { name: 'Ask' }));

    expect(leaves).toHaveBeenNthCalledWith(1, true);
  });

  it('answers in place once the answer has loaded', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Ask' }));

    expect(leaves).toHaveBeenNthCalledWith(1, false);
  });

  it('sends what was typed, trimmed', async () => {
    const { user, send } = setup();

    await user.type(field(), '  What does the Go worker render?  ');
    await user.click(screen.getByRole('button', { name: 'Ask' }));

    expect(send).toHaveBeenNthCalledWith(1, 'What does the Go worker render?');
  });

  /* The example pressed is the question meant, whatever is in the field. */
  it('sends the example pressed rather than what was typed', async () => {
    const { user, send } = setup();

    await user.type(field(), 'Something else');
    await user.click(screen.getByRole('button', { name: examples[0] }));

    expect(send).toHaveBeenNthCalledWith(1, examples[0]);
  });
});
