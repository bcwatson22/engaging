import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';

import { maxQuestion, minQuestion, questionField } from '@/constants/ask';

import { Box, type Send, useBox } from './Box';
import { Field, type FieldProps } from './Field';
import { Form } from './Form';

type Options = {
  isLoaded: boolean;
};

const question = 'What does the Go worker render?';

const firstLine = 'First line';

/* Stops jsdom attempting the GET when nothing takes the submit, which it
   reports as not implemented. */
const onSubmit = vi.fn<(event: SubmitEvent) => void>((event) =>
  event.preventDefault(),
);

/* Stands in for the answer island, which hands the Box its send once it
   has loaded. */
const Island = ({ send }: { send: Send }) => {
  const { sendRef } = useBox();

  useEffect(() => {
    sendRef.current = send;
  }, [sendRef, send]);

  return null;
};

const textbox = (): HTMLTextAreaElement =>
  screen.getByRole('textbox', { name: 'Your question' });

const setup = (options?: Partial<Options>, props?: Partial<FieldProps>) => {
  const { isLoaded }: Options = { isLoaded: true, ...options };
  const send = vi.fn<Send>();

  render(
    <Box>
      <Form>
        <label htmlFor="field">Your question</label>
        <Field id="field" {...props} />
      </Form>
      {isLoaded && <Island send={send} />}
    </Box>,
  );

  return {
    field: textbox(),
    send,
    user: userEvent.setup(),
  };
};

describe('Field', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.addEventListener('submit', onSubmit);
  });

  afterEach(() => {
    document.removeEventListener('submit', onSubmit);
  });

  it('is named so the ask page can read it', () => {
    const { field } = setup();

    expect(field).toHaveAttribute('name', questionField);
  });

  it('holds a question between the lengths the service takes', () => {
    const { field } = setup();

    expect(field).toHaveAttribute('minlength', String(minQuestion));
    expect(field).toHaveAttribute('maxlength', String(maxQuestion));
  });

  it('starts with the question the Box was given', () => {
    render(
      <Box question={question}>
        <label htmlFor="field">Your question</label>
        <Field id="field" />
      </Box>,
    );

    expect(textbox()).toHaveValue(question);
  });

  it('sends on Enter', async () => {
    const { user, field, send } = setup();

    await user.type(field, `${question}{Enter}`);

    expect(send).toHaveBeenNthCalledWith(1, question);
  });

  it('makes a new line on Shift+Enter', async () => {
    const { user, field, send } = setup();

    await user.type(field, `${firstLine}{Shift>}{Enter}{/Shift}`);

    expect(send).not.toHaveBeenCalled();
    expect(field).toHaveValue(`${firstLine}\n`);
  });

  /* Before the island has loaded, Enter would send the form off to /ask,
     so it types a new line as any textarea does. */
  it('makes a new line on Enter until the answer has loaded', async () => {
    const { user, field } = setup({ isLoaded: false });

    await user.type(field, `${firstLine}{Enter}`);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(field).toHaveValue(`${firstLine}\n`);
  });

  /* An input method composing a character uses Enter to accept it, which
     must not send a half-written question. */
  it('leaves Enter alone while a character is being composed', () => {
    const { field, send } = setup();

    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });

    expect(send).not.toHaveBeenCalled();
  });
});
