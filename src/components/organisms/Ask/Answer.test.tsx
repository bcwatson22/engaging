import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { citationRepoPrefix, messages } from '@/constants/ask';
import { domainName } from '@/constants/common';
import { type AskEvent, type Result, sendAsk } from '@/data/functions/sendAsk';

import { Answer, announcementFor, type AnswerProps } from './Answer';

vi.mock('@/data/functions/sendAsk', () => ({
  sendAsk: vi.fn<typeof import('@/data/functions/sendAsk').sendAsk>(),
}));

type SetupOptions = {
  result: Result;
};

const question = 'What does the Go worker render?';
const readme = {
  title: 'engaging-worker README',
  url: `${citationRepoPrefix}engaging-worker#readme`,
};
const cv = { title: 'CV', url: `${domainName}/cv` };

const streamOf = (events: AskEvent[], wait?: Promise<void>): Result => ({
  outcome: 'streaming',
  events: (async function* () {
    for (const event of events) {
      if (wait && event.type === 'done') await wait;

      yield event;
    }
  })(),
});

const answered = (): Result =>
  streamOf([
    { type: 'delta', text: 'It renders the **CV PDF** and splash screens.' },
    { type: 'citation', ...readme },
    { type: 'citation', ...cv },
    { type: 'done' },
  ]);

/* Answer takes over a form rendered elsewhere, as it does inside Ask, so the
   test renders the smallest form that has what it looks for. */
const setup = (
  options?: Partial<SetupOptions>,
  props?: Partial<AnswerProps>,
) => {
  const setupOptions: SetupOptions = {
    result: answered(),
    ...options,
  };
  const setupProps: AnswerProps = {
    formId: 'ask-form',
    ...props,
  };

  vi.mocked(sendAsk).mockResolvedValue(setupOptions.result);

  const user = userEvent.setup();
  const rendered = render(
    <>
      <form id={setupProps.formId}>
        <label htmlFor="ask-field">Your question</label>
        <textarea id="ask-field" name="q" />
        <button type="submit">Ask</button>
      </form>
      <Answer {...setupProps} />
    </>,
  );

  const ask = async (typed: string = question): Promise<void> => {
    await user.type(
      screen.getByRole('textbox', { name: 'Your question' }),
      typed,
    );
    await user.click(screen.getByRole('button', { name: 'Ask' }));
  };

  return { ...rendered, user, ask };
};

const answer = () => screen.getByRole('region', { name: question });

describe('announcementFor', () => {
  it.each([
    ['nothing before anything is asked', 'idle', 0, ''],
    ['that it is working', 'streaming', 0, 'Finding an answer…'],
    ['how many sources there are', 'answered', 2, 'Answer ready, 2 sources.'],
    ['one source as one', 'answered', 1, 'Answer ready, 1 source.'],
    ['why there was no answer', 'declined', 0, messages.declined],
    ['a failure', 'failed', 0, messages.failed],
  ] as const)('says %s', (_, outcome, sources, said) => {
    expect(announcementFor(outcome, sources)).toBe(said);
  });
});

describe('Answer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('has no detectable WCAG A or AA violations once answered', async () => {
    const { container, ask } = setup();

    await ask();
    await screen.findByRole('list', { name: 'Sources' });

    await expect(container).toHaveNoViolations();
  });

  it('shows nothing before anything is asked', () => {
    setup();

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('heads the answer with the question', async () => {
    const { ask } = setup();

    await ask();

    expect(
      screen.getByRole('heading', { level: 3, name: question }),
    ).toBeVisible();
  });

  it('shows the answer as formatted text', async () => {
    const { ask } = setup();

    await ask();

    expect(await within(answer()).findByText('CV PDF')).toContainHTML(
      '<strong>CV PDF</strong>',
    );
  });

  it('links each source, opening in a new tab', async () => {
    const { ask } = setup();

    await ask();

    const sources = await screen.findByRole('list', { name: 'Sources' });

    expect(
      within(sources).getByRole('link', { name: /engaging-worker README/ }),
    ).toHaveAttribute('href', readme.url);
    expect(within(sources).getByRole('link', { name: /CV/ })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it('says when the answer is ready, and from how many sources', async () => {
    const { ask } = setup();

    await ask();

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Answer ready, 2 sources.',
      ),
    );
  });

  it('is busy, with placeholder lines, until the first words arrive', async () => {
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { ask } = setup();

    vi.mocked(sendAsk).mockImplementation(async () => {
      await gate;

      return answered();
    });

    await ask();

    const body = answer().querySelector('[aria-busy]');

    expect(body).toHaveAttribute('aria-busy', 'true');
    expect(body?.querySelector('.thinking')).toBeInTheDocument();

    release();

    await waitFor(() => expect(body).toHaveAttribute('aria-busy', 'false'));
  });

  it('drops the placeholder once words arrive, while still busy', async () => {
    let release = (): void => undefined;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { ask } = setup({
      result: streamOf(
        [{ type: 'delta', text: 'Partly there' }, { type: 'done' }],
        wait,
      ),
    });

    await ask();
    await within(answer()).findByText('Partly there');

    const body = answer().querySelector('[aria-busy]');

    expect(body).toHaveAttribute('aria-busy', 'true');
    expect(body?.querySelector('.thinking')).not.toBeInTheDocument();

    release();
  });

  it('explains an answer with no source, rather than listing none', async () => {
    const { ask } = setup({
      result: streamOf([
        { type: 'delta', text: "That isn't in my CV or READMEs." },
        { type: 'done' },
      ]),
    });

    await ask();

    expect(await within(answer()).findByText(messages.declined)).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Sources' })).toBeNull();
  });

  it.each([
    ['limited', { outcome: 'limited' }],
    ['disabled', { outcome: 'disabled' }],
    ['failed', { outcome: 'failed' }],
  ] as const)('explains an answer that was %s', async (outcome, result) => {
    const { ask } = setup({ result });

    await ask();

    expect(await within(answer()).findByText(messages[outcome])).toBeVisible();
  });

  it('explains a question too short to send', async () => {
    const { ask } = setup();

    await ask('Hi');

    expect(
      within(screen.getByRole('region', { name: 'Hi' })).getByText(
        messages.invalid,
      ),
    ).toBeVisible();
  });
});
