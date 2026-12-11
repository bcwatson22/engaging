import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { citationRepoPrefix, messages } from '@/constants/ask';
import { domainName } from '@/constants/common';
import { type AskEvent, type Result, sendAsk } from '@/data/functions/sendAsk';

import { Answer, announcementFor } from './Answer';
import { Box } from './Box';
import { Field } from './Field';
import { Form } from './Form';

vi.mock('@/data/functions/sendAsk', () => ({
  sendAsk: vi.fn<typeof import('@/data/functions/sendAsk').sendAsk>(),
}));

type SetupOptions = {
  result: Result;
  isPaused: boolean;
  isReduced: boolean;
  /* The answer's opening, as a transition still running on it. */
  opening?: Promise<Animation>;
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

/* Answer takes over a form rendered beside it, as it does inside Ask, so the
   test renders the smallest one that has what it needs. */
const setup = (options?: Partial<SetupOptions>) => {
  const setupOptions: SetupOptions = {
    result: answered(),
    isPaused: false,
    isReduced: false,
    ...options,
  };

  vi.mocked(sendAsk).mockResolvedValue(setupOptions.result);

  document.documentElement.dataset.motion = setupOptions.isPaused
    ? 'paused'
    : 'running';
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: setupOptions.isReduced && query.includes('reduce'),
        media: query,
      }) as MediaQueryList,
  );
  vi.spyOn(Element.prototype, 'getAnimations').mockReturnValue(
    setupOptions.opening
      ? [{ finished: setupOptions.opening } as Animation]
      : [],
  );

  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');

  const user = userEvent.setup();
  const rendered = render(
    <Box>
      <Form>
        <label htmlFor="ask-field">Your question</label>
        <Field id="ask-field" />
        <button type="submit">Ask</button>
      </Form>
      <Answer />
    </Box>,
  );

  const ask = async (typed: string = question): Promise<void> => {
    await user.type(
      screen.getByRole('textbox', { name: 'Your question' }),
      typed,
    );
    await user.click(screen.getByRole('button', { name: 'Ask' }));
  };

  return { ...rendered, user, ask, scrollIntoView };
};

const answer = () => screen.getByRole('region', { name: question });

const twoSources = 'Answer ready, 2 sources.';

/* The answer's opening transition, finished or cut short when a test says. */
const transition = () => {
  let opened = (): void => undefined;
  let cut = (): void => undefined;
  const opening = new Promise<Animation>((resolve, reject) => {
    opened = () => resolve({} as Animation);
    cut = () => reject(new DOMException('Cancelled', 'AbortError'));
  });

  return { opening, opened, cut };
};

const heading = () => screen.getByRole('heading', { level: 3, name: question });

describe('announcementFor', () => {
  it.each([
    {
      what: 'nothing before anything is asked',
      outcome: 'idle',
      sources: 0,
      said: '',
    },
    {
      what: 'that it is working',
      outcome: 'streaming',
      sources: 0,
      said: 'Finding an answer…',
    },
    {
      what: 'how many sources there are',
      outcome: 'answered',
      sources: 2,
      said: twoSources,
    },
    {
      what: 'one source as one',
      outcome: 'answered',
      sources: 1,
      said: 'Answer ready, 1 source.',
    },
    {
      what: 'why there was no answer',
      outcome: 'declined',
      sources: 0,
      said: messages.declined,
    },
    { what: 'a failure', outcome: 'failed', sources: 0, said: messages.failed },
  ] as const)('says $what', ({ outcome, sources, said }) => {
    expect(announcementFor(outcome, sources)).toBe(said);
  });
});

describe('Answer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('has no detectable WCAG AA violations once answered', async () => {
    const { container, ask } = setup();

    await ask();
    await screen.findByRole('list', { name: 'Sources' });

    await expect(container).toHaveNoViolations();
  });

  it('renders nothing before anything is asked', () => {
    setup();

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('heads the answer with the question', async () => {
    const { ask } = setup();

    await ask();

    expect(heading()).toBeVisible();
  });

  it('brings the question into view once the answer has opened', async () => {
    const { opening, opened } = transition();
    const { ask, scrollIntoView } = setup({ opening });

    await ask();

    expect(scrollIntoView).not.toHaveBeenCalled();

    opened();

    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenNthCalledWith(1, {
        block: 'start',
        behavior: 'smooth',
      }),
    );
    expect(scrollIntoView.mock.contexts[0]).toBe(heading());
  });

  /* A transition cut short rejects rather than resolving, and the answer
     still wants showing. */
  it('brings the question into view when the opening is cut short', async () => {
    const { opening, cut } = transition();
    const { ask, scrollIntoView } = setup({ opening });

    await ask();
    cut();

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
  });

  it.each([
    { when: 'with motion paused', options: { isPaused: true } },
    {
      when: 'when the system asks for reduced motion',
      options: { isReduced: true },
    },
  ])('jumps to the question $when', async ({ options }) => {
    const { ask, scrollIntoView } = setup(options);

    await ask();

    await waitFor(() =>
      expect(scrollIntoView).toHaveBeenNthCalledWith(1, {
        block: 'start',
        behavior: 'instant',
      }),
    );
  });

  it('renders the answer as formatted text', async () => {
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
      expect(screen.getByRole('status')).toHaveTextContent(twoSources),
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
    const partial = 'Partly there';
    let release = (): void => undefined;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { ask } = setup({
      result: streamOf(
        [{ type: 'delta', text: partial }, { type: 'done' }],
        wait,
      ),
    });

    await ask();
    await within(answer()).findByText(partial);

    const body = answer().querySelector('[aria-busy]');

    expect(body).toHaveAttribute('aria-busy', 'true');
    expect(body?.querySelector('.thinking')).not.toBeInTheDocument();

    release();
  });

  it('explains an answer with no source, rather than listing none', async () => {
    const { ask } = setup({
      result: streamOf([
        { type: 'delta', text: `That isn't in my CV or READMEs.` },
        { type: 'done' },
      ]),
    });

    await ask();

    expect(await within(answer()).findByText(messages.declined)).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Sources' })).toBeNull();
  });

  it.each([
    { outcome: 'limited' },
    { outcome: 'disabled' },
    { outcome: 'failed' },
  ] as const)('explains an answer that was $outcome', async ({ outcome }) => {
    const { ask } = setup({ result: { outcome } });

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
