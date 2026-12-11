import {
  act,
  fireEvent,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';

import { Box, type BoxValue, useBox } from '@/components/organisms/Ask/Box';
import { Dialog } from '@/components/organisms/Ask/Dialog';
import { Field } from '@/components/organisms/Ask/Field';
import { Form } from '@/components/organisms/Ask/Form';
import {
  citationRepoPrefix,
  examples,
  maxQuestion,
  questionField,
} from '@/constants/ask';
import { domainName } from '@/constants/common';
import { type AskEvent, type Result, sendAsk } from '@/data/functions/sendAsk';

import { isAllowed, useAsk } from './useAsk';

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
const headingId = 'ask-heading';
const another = 'Something else?';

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

/* The hook takes over a form the server rendered, through the Box, so the
   test renders the real pieces around it, shaped like Ask's: the dialog, the
   field, the Ask button, and an example button carrying its question under
   the field's name. */
const setup = (options?: Partial<SetupOptions>) => {
  const setupOptions: SetupOptions = {
    result: answered(),
    ...options,
  };

  vi.mocked(sendAsk).mockResolvedValue(setupOptions.result);

  let box: BoxValue | undefined;

  /* Keeps hold of what the Box shares, to check what the hook leaves there. */
  const Spy = () => {
    box = useBox();

    return null;
  };

  const wrapper = ({ children }: { children: ReactNode }) => (
    <Box>
      <Dialog labelledBy={headingId}>
        <h2 id={headingId}>Ask about my work</h2>
        <Form>
          <label htmlFor="ask-field">Your question</label>
          <Field id="ask-field" />
          <button type="submit">Ask</button>
          <button type="submit" name={questionField} value={examples[0]}>
            {examples[0]}
          </button>
        </Form>
        <Spy />
        {children}
      </Dialog>
    </Box>
  );

  const user = userEvent.setup();
  const rendered = renderHook(() => useAsk(), { wrapper });
  const dialog = screen.getByRole('dialog', { hidden: true });

  act(() => (dialog as HTMLDialogElement).showModal());

  const heading = document.createElement('h3');
  heading.tabIndex = -1;
  document.body.append(heading);

  rendered.result.current.headingRef.current = heading;

  const textarea = screen.getByRole('textbox', { name: 'Your question' });
  const send = screen.getByRole('button', { name: 'Ask' });
  const example = screen.getByRole('button', { name: examples[0] });

  const ask = async (typed: string = question): Promise<void> => {
    await user.type(textarea, typed);
    await user.click(send);
  };

  const close = (): void => act(() => (dialog as HTMLDialogElement).close());

  return {
    ...rendered,
    user,
    textarea,
    send,
    example,
    heading,
    ask,
    close,
    box: (): BoxValue => box as BoxValue,
  };
};

describe('isAllowed', () => {
  it.each([
    { place: 'this site', url: cv.url },
    { place: 'this site without www', url: 'https://engaging.engineering/cv' },
    { place: `one of Billy's repositories`, url: readme.url },
  ])('allows a link to $place', ({ url }) => {
    expect(isAllowed(url)).toBe(true);
  });

  it.each([
    { place: 'another site', url: 'https://example.com/cv' },
    {
      place: `someone else's repository`,
      url: 'https://github.com/someone/engaging',
    },
    { place: 'this site over http', url: 'http://engaging.engineering/cv' },
    { place: 'a script', url: 'javascript:alert(1)' },
    { place: 'something that is not an address', url: 'not a url' },
  ])('refuses a link to $place', ({ url }) => {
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

    /* The answer hasn't opened yet, so a scroll from here would stop short.
       Answer scrolls to it once it has. */
    it('focuses the answer heading without scrolling to it', async () => {
      const { heading, ask } = setup();
      const focus = vi.spyOn(heading, 'focus');

      await ask();

      expect(focus).toHaveBeenNthCalledWith(1, { preventScroll: true });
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

    /* The field's maxLength stops typing past the limit, so a longer one is
       set directly, as a paste in an older browser could. */
    it('reports a question too long to send as invalid', async () => {
      const { result, textarea, user, send } = setup();

      fireEvent.change(textarea, {
        target: { value: 'a'.repeat(maxQuestion + 1) },
      });
      await user.click(send);

      expect(result.current.outcome).toBe('invalid');
      expect(sendAsk).not.toHaveBeenCalled();
    });

    it('reports a refusal before the answer started', async () => {
      const { result, ask } = setup({ result: { outcome: 'limited' } });

      await ask();

      expect(result.current.outcome).toBe('limited');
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
          { type: 'delta', text: `That isn't in my CV or READMEs.` },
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
      const retried = 'A second try.';
      const { result, ask } = setup({
        result: streamOf([
          { type: 'delta', text: 'A first try.' },
          { type: 'citation', ...readme },
          { type: 'reset' },
          { type: 'delta', text: retried },
          { type: 'done' },
        ]),
      });

      await ask();

      await waitFor(() => expect(result.current.outcome).toBe('declined'));
      expect(result.current.text).toBe(retried);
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
      await ask(another);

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
      await ask(another);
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
      await ask(another);
      await act(async () => gate.resolve());

      expect(result.current.outcome).toBe('disabled');
      expect(result.current.text).toBe('');
    });
  });

  /* The box can be closed by a click anywhere outside it, so closing is not
     taken as giving up: the answer carries on and is there on reopening. */
  describe('closing the box', () => {
    it('lets the answer carry on', async () => {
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

      expect(signal.aborted).toBe(false);

      await act(async () => gate.resolve());
    });

    it('finishes the answer out of sight', async () => {
      const gate = deferred();
      const { result, ask, close } = setup({
        result: streamOf(
          [
            { type: 'delta', text: 'Part' },
            { type: 'citation', ...readme },
            { type: 'done' },
          ],
          { after: 1, wait: gate.promise },
        ),
      });

      await ask();
      await waitFor(() => expect(result.current.text).toBe('Part'));
      close();
      await act(async () => gate.resolve());

      await waitFor(() => expect(result.current.outcome).toBe('answered'));
    });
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

    /* So the form goes back to sending itself to /ask, as with no script. */
    it('hands the form back', () => {
      const { box, unmount } = setup();

      unmount();

      expect(box().sendRef.current).toBeNull();
    });

    it('takes the form over while mounted', () => {
      const { box } = setup();

      expect(box().sendRef.current).toEqual(expect.any(Function));
    });
  });
});
