import { act, renderHook, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  citationRepoPrefix,
  examples,
  maxQuestion,
  questionField,
} from '@/constants/ask';
import { domainName } from '@/constants/common';
import { type AskEvent, type Result, sendAsk } from '@/data/functions/sendAsk';

import { isAllowed, useAsk, type UseAskParams } from './useAsk';

vi.mock('@/data/functions/sendAsk', () => ({
  sendAsk: vi.fn<typeof import('@/data/functions/sendAsk').sendAsk>(),
}));

type SetupOptions = {
  result: Result;
};

type Deferred = {
  promise: Promise<void>;
  resolve: () => void;
};

const question = 'What does the Go worker render?';
const readme = {
  title: 'engaging-worker README',
  url: `${citationRepoPrefix}engaging-worker#readme`,
};
const cv = { title: 'CV', url: `${domainName}/cv` };

const deferred = (): Deferred => {
  let resolve = (): void => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
};

/* The events a stream would yield, optionally waiting on a gate before the
   rest, so a test can act while an answer is still arriving. */
const streamOf = (
  events: AskEvent[],
  gate?: { after: number; wait: Promise<void> },
): Result => ({
  outcome: 'streaming',
  events: (async function* () {
    for (const [index, event] of events.entries()) {
      if (gate && index === gate.after) await gate.wait;

      yield event;
    }
  })(),
});

/* A function, since a generator can be read only once. */
const answered = (): Result =>
  streamOf([
    { type: 'delta', text: 'It renders the CV PDF ' },
    { type: 'delta', text: 'and the splash screens.' },
    { type: 'citation', ...readme },
    { type: 'done' },
  ]);

/* The hook takes over a form the server rendered, found by id, so the test
   supplies one shaped like Ask's: the field, the Ask button, and an example
   button carrying its question under the field's name. */
const buildForm = (formId: string): HTMLFormElement => {
  const form = document.createElement('form');
  form.id = formId;

  const field = document.createElement('textarea');
  field.name = questionField;
  field.setAttribute('aria-label', 'Your question');

  const send = document.createElement('button');
  send.type = 'submit';
  send.textContent = 'Ask';

  const example = document.createElement('button');
  example.type = 'submit';
  example.name = questionField;
  example.value = examples[0];
  example.textContent = examples[0];

  form.append(field, send, example);
  document.body.append(form);

  return form;
};

const setup = (
  options?: Partial<SetupOptions>,
  params?: Partial<UseAskParams>,
) => {
  const setupOptions: SetupOptions = {
    result: answered(),
    ...options,
  };
  const setupParams: UseAskParams = {
    formId: 'ask-form',
    dialogId: 'ask-dialog',
    ...params,
  };

  vi.mocked(sendAsk).mockResolvedValue(setupOptions.result);

  const user = userEvent.setup();
  const form = buildForm(setupParams.formId);
  const dialog = document.createElement('dialog');
  dialog.id = 'ask-dialog';
  document.body.append(dialog);

  const heading = document.createElement('h3');
  heading.tabIndex = -1;
  document.body.append(heading);

  const rendered = renderHook(() => useAsk(setupParams));

  rendered.result.current.headingRef.current = heading;

  const textarea = form.querySelector('textarea') as HTMLTextAreaElement;
  const [send, example] = form.querySelectorAll('button');

  const ask = async (typed: string = question): Promise<void> => {
    await user.type(textarea, typed);
    await user.click(send);
  };

  const close = (): void =>
    act(() => {
      dialog.dispatchEvent(new Event('close'));
    });

  return {
    ...rendered,
    user,
    form,
    textarea,
    send,
    example,
    dialog,
    heading,
    ask,
    close,
  };
};

describe('isAllowed', () => {
  it.each([
    ['this site', `${domainName}/cv`],
    ['this site without www', 'https://engaging.engineering/cv'],
    ["one of Billy's repositories", readme.url],
  ])('allows a link to %s', (_, url) => {
    expect(isAllowed(url)).toBe(true);
  });

  it.each([
    ['another site', 'https://example.com/cv'],
    ["someone else's repository", 'https://github.com/someone/engaging'],
    ['this site over http', 'http://engaging.engineering/cv'],
    ['a script', 'javascript:alert(1)'],
    ['something that is not an address', 'not a url'],
  ])('refuses a link to %s', (_, url) => {
    expect(isAllowed(url)).toBe(false);
  });
});

describe('useAsk', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.replaceChildren();
  });

  it('starts with nothing asked', () => {
    const {
      result: { current },
    } = setup();

    expect(current.outcome).toBe('idle');
    expect(current.question).toBe('');
    expect(current.text).toBe('');
    expect(current.citations).toEqual([]);
  });

  describe('asking', () => {
    it('sends what was typed, trimmed', async () => {
      const { ask } = setup();

      await ask(`  ${question}  `);

      expect(sendAsk).toHaveBeenNthCalledWith(
        1,
        question,
        expect.any(AbortSignal),
      );
    });

    it('sends the example that was pressed, not what is in the field', async () => {
      const { user, textarea, example } = setup();

      await user.type(textarea, question);
      await user.click(example);

      expect(sendAsk).toHaveBeenNthCalledWith(
        1,
        examples[0],
        expect.any(AbortSignal),
      );
    });

    it('records the question as asked', async () => {
      const { result, ask } = setup();

      await ask();

      expect(result.current.question).toBe(question);
    });

    it('moves focus to the answer heading', async () => {
      const { heading, ask } = setup();

      await ask();

      expect(document.activeElement).toBe(heading);
    });

    it('sends nothing for a question too short to answer', async () => {
      const { ask } = setup();

      await ask('Hi');

      expect(sendAsk).not.toHaveBeenCalled();
    });

    it('reports a question too short to answer as invalid', async () => {
      const { result, ask } = setup();

      await ask('Hi');

      expect(result.current.outcome).toBe('invalid');
    });

    it('reports a question too long to send as invalid', async () => {
      const { result, textarea, form } = setup();

      textarea.value = 'a'.repeat(maxQuestion + 1);
      act(() => form.requestSubmit());

      expect(result.current.outcome).toBe('invalid');
      expect(sendAsk).not.toHaveBeenCalled();
    });

    it('reports a refusal before the answer started', async () => {
      const { result, ask } = setup({ result: { outcome: 'limited' } });

      await ask();

      expect(result.current.outcome).toBe('limited');
    });
  });

  describe('the keyboard', () => {
    it('sends on Enter', async () => {
      const { user, textarea } = setup();

      await user.type(textarea, `${question}{Enter}`);

      expect(sendAsk).toHaveBeenNthCalledWith(
        1,
        question,
        expect.any(AbortSignal),
      );
    });

    it('makes a new line on Shift+Enter', async () => {
      const { user, textarea } = setup();

      await user.type(textarea, 'First line{Shift>}{Enter}{/Shift}');

      expect(sendAsk).not.toHaveBeenCalled();
      expect(textarea.value).toBe('First line\n');
    });

    /* An input method composing a character uses Enter to accept it, which
       must not send a half-written question. */
    it('leaves Enter alone while a character is being composed', () => {
      const { textarea } = setup();

      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }),
      );

      expect(sendAsk).not.toHaveBeenCalled();
    });
  });

  describe('the answer', () => {
    it('builds the text from each part as it arrives', async () => {
      const { result, ask } = setup();

      await ask();

      await waitFor(() =>
        expect(result.current.text).toBe(
          'It renders the CV PDF and the splash screens.',
        ),
      );
    });

    it('lists its sources', async () => {
      const { result, ask } = setup();

      await ask();

      await waitFor(() => expect(result.current.citations).toEqual([readme]));
    });

    it('is answered once done with a source', async () => {
      const { result, ask } = setup();

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('answered'));
    });

    it('is declined once done with no source', async () => {
      const { result, ask } = setup({
        result: streamOf([
          { type: 'delta', text: "That isn't in my CV or READMEs." },
          { type: 'done' },
        ]),
      });

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('declined'));
    });

    it('lists a source cited twice once', async () => {
      const { result, ask } = setup({
        result: streamOf([
          { type: 'citation', ...readme },
          { type: 'citation', ...cv },
          { type: 'citation', ...readme },
          { type: 'done' },
        ]),
      });

      await ask();

      await waitFor(() =>
        expect(result.current.citations).toEqual([readme, cv]),
      );
    });

    it('drops a source pointing anywhere else', async () => {
      const { result, ask } = setup({
        result: streamOf([
          { type: 'citation', title: 'Elsewhere', url: 'https://example.com' },
          { type: 'delta', text: 'An answer.' },
          { type: 'done' },
        ]),
      });

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('declined'));
      expect(result.current.citations).toEqual([]);
    });

    /* A reset means the service is starting the answer again, so whatever
       arrived before it, sources included, belonged to an answer that no
       longer exists. */
    it('starts again from nothing on a reset', async () => {
      const { result, ask } = setup({
        result: streamOf([
          { type: 'delta', text: 'A first try.' },
          { type: 'citation', ...readme },
          { type: 'reset' },
          { type: 'delta', text: 'A second try.' },
          { type: 'done' },
        ]),
      });

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('declined'));
      expect(result.current.text).toBe('A second try.');
      expect(result.current.citations).toEqual([]);
    });

    it('fails on an error part-way through', async () => {
      const { result, ask } = setup({
        result: streamOf([
          { type: 'delta', text: 'Part of an answer' },
          { type: 'error' },
        ]),
      });

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('failed'));
    });

    it('is streaming until it finishes', async () => {
      const gate = deferred();
      const { result, ask } = setup({
        result: streamOf([{ type: 'delta', text: 'Part' }, { type: 'done' }], {
          after: 1,
          wait: gate.promise,
        }),
      });

      await ask();

      await waitFor(() => expect(result.current.text).toBe('Part'));
      expect(result.current.outcome).toBe('streaming');

      await act(async () => gate.resolve());
    });
  });

  describe('asking again', () => {
    it('stops the answer still arriving', async () => {
      const { ask } = setup();

      await ask();
      await ask(' again');

      const [, signal] = vi.mocked(sendAsk).mock.calls[0];

      expect(signal.aborted).toBe(true);
    });

    it('clears the last answer', async () => {
      const { result, ask, textarea, user } = setup();

      await ask();
      await waitFor(() => expect(result.current.outcome).toBe('answered'));

      vi.mocked(sendAsk).mockResolvedValue({ outcome: 'failed' });
      await user.clear(textarea);
      await ask('Something else?');

      await waitFor(() => expect(result.current.outcome).toBe('failed'));
      expect(result.current.text).toBe('');
      expect(result.current.citations).toEqual([]);
    });

    it('ignores an outcome from the question it replaced', async () => {
      const gate = deferred();
      const { result, ask, textarea, user } = setup();

      vi.mocked(sendAsk)
        .mockImplementationOnce(async () => {
          await gate.promise;

          return { outcome: 'limited' };
        })
        .mockResolvedValueOnce(answered());

      await ask();
      await user.clear(textarea);
      await ask('Something else?');
      await act(async () => gate.resolve());

      await waitFor(() => expect(result.current.outcome).toBe('answered'));
    });

    it('ignores the rest of the answer it replaced', async () => {
      const gate = deferred();
      const { result, ask, textarea, user } = setup();

      vi.mocked(sendAsk)
        .mockResolvedValueOnce(
          streamOf(
            [
              { type: 'delta', text: 'Old' },
              { type: 'delta', text: ' and stale' },
              { type: 'done' },
            ],
            { after: 1, wait: gate.promise },
          ),
        )
        .mockResolvedValueOnce({ outcome: 'disabled' });

      await ask();
      await waitFor(() => expect(result.current.text).toBe('Old'));
      await user.clear(textarea);
      await ask('Something else?');
      await act(async () => gate.resolve());

      expect(result.current.outcome).toBe('disabled');
      expect(result.current.text).toBe('');
    });
  });

  describe('closing the box', () => {
    it('stops the answer', async () => {
      const gate = deferred();
      const { ask, close } = setup({
        result: streamOf([{ type: 'delta', text: 'Part' }, { type: 'done' }], {
          after: 1,
          wait: gate.promise,
        }),
      });

      await ask();
      close();

      const [, signal] = vi.mocked(sendAsk).mock.calls[0];

      expect(signal.aborted).toBe(true);
    });

    it('clears an answer cut off part-way', async () => {
      const gate = deferred();
      const { result, ask, close } = setup({
        result: streamOf([{ type: 'delta', text: 'Part' }, { type: 'done' }], {
          after: 1,
          wait: gate.promise,
        }),
      });

      await ask();
      await waitFor(() => expect(result.current.text).toBe('Part'));
      close();
      await act(async () => gate.resolve());

      expect(result.current.outcome).toBe('idle');
    });

    it('keeps a finished answer', async () => {
      const { result, ask, close } = setup();

      await ask();
      await waitFor(() => expect(result.current.outcome).toBe('answered'));
      close();

      expect(result.current.outcome).toBe('answered');
    });
  });

  it('works on a page with no box to close', async () => {
    const { result, ask } = setup(undefined, { dialogId: undefined });

    await ask();

    await waitFor(() => expect(result.current.outcome).toBe('answered'));
  });

  describe('unmounting', () => {
    it('stops the answer', async () => {
      const gate = deferred();
      const { ask, unmount } = setup({
        result: streamOf([{ type: 'delta', text: 'Part' }, { type: 'done' }], {
          after: 1,
          wait: gate.promise,
        }),
      });

      await ask();
      unmount();

      const [, signal] = vi.mocked(sendAsk).mock.calls[0];

      expect(signal.aborted).toBe(true);
    });

    it('stops listening to the form', async () => {
      const { form, unmount } = setup();

      unmount();
      /* Nothing is listening now, so the browser would navigate. */
      form.addEventListener('submit', (event) => event.preventDefault());
      act(() => form.requestSubmit());

      expect(sendAsk).not.toHaveBeenCalled();
    });
  });
});
