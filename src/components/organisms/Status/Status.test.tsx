import { cleanup, render, screen, within } from '@testing-library/react';

import type * as Service from '@/data/types/status';

import {
  renderShare,
  shown,
  stateOf,
  Status,
  type StatusProps,
  states,
  varies,
  waitOf,
} from './Status';

const pdfUrl = 'https://artifacts.example.com/billy-watson-cv.pdf';

const renderedAt = '2026-08-17T09:00:00.000Z';
const checkedAt = '2026-08-17T11:00:00.000Z';
const brokenUrl = 'https://a.com';

const recordAt = (
  at: string,
  overrides: Partial<Service.Render> = {},
): Service.Render => ({
  at,
  result: pdfUrl,
  durationMs: 14_000,
  attempts: 3,
  elapsedMs: 49_000,
  ...overrides,
});

const check = (overrides: Partial<Service.Check> = {}): Service.Check => ({
  at: checkedAt,
  drifted: false,
  queued: false,
  stale: false,
  ...overrides,
});

const sweep = (overrides: Partial<Service.Sweep> = {}): Service.Sweep => ({
  at: checkedAt,
  checked: 12,
  problems: [],
  ...overrides,
});

const status: Service.Status = {
  links: sweep(),
  integrity: { 'cv-pdf': check(), 'startup-images': check() },
  artifacts: {
    'cv-pdf': [recordAt(renderedAt)],
    'startup-images': [recordAt(renderedAt, { result: '22 startup images' })],
  },
  queue: { waiting: 0, pending: 0, dead: 0 },
};

const setup = (props?: Partial<StatusProps>) =>
  render(<Status status={status} {...props} />);

const withHistory = (history: Service.Render[]): Service.Status => ({
  ...status,
  artifacts: { ...status.artifacts, 'cv-pdf': history },
});

const withProblems = (problems: Service.LinkResult[]): Service.Status => ({
  ...status,
  links: sweep({ problems }),
});

const withCheck = (found: Service.Check | null): Service.Status => ({
  ...status,
  integrity: { ...status.integrity, 'cv-pdf': found },
});

const countFor = (name: RegExp): string =>
  within(screen.getByText(name).closest('li') as HTMLElement).getByText(/^\d+$/)
    .textContent ?? '';

describe('Status', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-17T12:00:00.000Z'));
    cleanup();
  });

  it('has no detectable WCAG AA violations', async () => {
    const { container } = setup();

    vi.useRealTimers();

    await expect(container).toHaveNoViolations();
  });

  afterEach(() => vi.useRealTimers());

  it('names the panel for assistive technology', () => {
    setup();

    expect(
      screen.getByRole('region', { name: /service status/i }),
    ).toBeInTheDocument();
  });

  it('says what each artifact is, rather than what the service calls it', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: /cv document/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /splash screens/i }),
    ).toBeInTheDocument();
  });

  describe('freshness', () => {
    it('leads with how long ago, which is what someone came for', () => {
      setup();

      expect(screen.getAllByText('3 hours ago')).toHaveLength(2);
    });

    it('keeps the exact moment in the markup', () => {
      setup();

      expect(screen.getAllByText(/GMT/)[0]).toHaveAttribute(
        'datetime',
        renderedAt,
      );
    });

    it('says so for an artifact that has never been rendered', () => {
      setup({ status: withHistory([]) });

      expect(screen.getByText(/not rendered since/i)).toBeInTheDocument();
    });
  });

  describe('the wait-and-render bar', () => {
    it('states both segments in text', () => {
      setup();

      expect(screen.getAllByText(/waited/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/rendered/i).length).toBeGreaterThan(0);
    });

    it('reads the wait and the render as durations', () => {
      setup();

      expect(
        screen.getAllByText(/35s over 3 attempts/i).length,
      ).toBeGreaterThan(0);
      expect(screen.getAllByText('14s').length).toBeGreaterThan(0);
    });

    it('reads a single attempt in the singular', () => {
      setup({
        status: withHistory([recordAt(renderedAt, { attempts: 1 })]),
      });

      expect(screen.getAllByText(/1 attempt$/i).length).toBeGreaterThan(0);
    });
  });

  describe('render times', () => {
    const history = [
      recordAt(renderedAt, { durationMs: 20_000 }),
      recordAt('2026-08-16T09:00:00.000Z', { durationMs: 10_000 }),
    ];

    it('offers the same numbers as a table, not only as bars', () => {
      setup({ status: withHistory(history) });

      expect(
        screen.getByRole('table', { name: /render time/i }),
      ).toBeInTheDocument();
    });

    it('lists every render it drew', () => {
      setup({ status: withHistory(history) });

      const table = screen.getByRole('table', { name: /render time/i });

      expect(within(table).getByText('20s')).toBeInTheDocument();
      expect(within(table).getByText('10s')).toBeInTheDocument();
    });

    it('draws nothing until there is more than one render', () => {
      setup();

      expect(
        screen.queryByRole('table', { name: /render time/i }),
      ).not.toBeInTheDocument();
    });

    it('draws no more than it can show legibly', () => {
      const many = Array.from({ length: shown + 5 }, (_, index) =>
        recordAt(new Date(Date.UTC(2026, 7, index + 1)).toISOString()),
      );

      setup({ status: withHistory(many) });

      const table = screen.getByRole('table', { name: /render time/i });

      expect(within(table).getAllByRole('row')).toHaveLength(shown + 1);
    });
  });

  describe('the integrity check', () => {
    it('says when an artifact still matches its page', () => {
      setup();

      expect(screen.getAllByText(states.current.says).length).toBeGreaterThan(
        0,
      );
    });

    it('says when a page changed and a re-render is on its way', () => {
      setup({ status: withCheck(check({ drifted: true, queued: true })) });

      expect(screen.getByText(states.queued.says)).toBeInTheDocument();
    });

    it('says when a re-render did not put it right', () => {
      setup({
        status: withCheck(check({ drifted: true, stale: true })),
      });

      expect(screen.getByText(states.stale.says)).toBeInTheDocument();
    });

    it('says when no check has run yet', () => {
      setup({ status: withCheck(null) });

      expect(screen.getByText(states.unchecked.says)).toBeInTheDocument();
    });

    it('says when it last looked', () => {
      setup();

      expect(
        screen.getAllByText(/checked an hour ago/i).length,
      ).toBeGreaterThan(0);
    });

    it('gives no time for a check that has never run', () => {
      setup({
        status: {
          ...status,
          integrity: { 'cv-pdf': null, 'startup-images': null },
        },
      });

      expect(screen.queryByText(/checked .* ago/i)).not.toBeInTheDocument();
    });
  });

  describe('the outbound links', () => {
    it('reassures with a count when they all answered', () => {
      setup();

      expect(
        screen.getByText(/12 outbound links checked/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/all answering/i)).toBeInTheDocument();
    });

    it('says how many did not answer', () => {
      setup({
        status: withProblems([
          { url: brokenUrl, status: 404, state: 'broken' },
        ]),
      });

      expect(screen.getByText(/1 not answering/i)).toBeInTheDocument();
    });

    it('names the link that failed, so it can be fixed', () => {
      setup({
        status: withProblems([
          { url: brokenUrl, status: 404, state: 'broken' },
        ]),
      });

      expect(screen.getByText(brokenUrl)).toBeInTheDocument();
      expect(screen.getByText(/did not answer \(404\)/i)).toBeInTheDocument();
    });

    it('renders a blocked host without calling it broken', () => {
      setup({
        status: withProblems([
          { url: 'https://linkedin.com', status: 999, state: 'blocked' },
        ]),
      });

      expect(
        screen.getByText(/refused an automated check/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/all answering/i)).toBeInTheDocument();
    });

    it('omits a status nobody can act on', () => {
      setup({
        status: withProblems([{ url: brokenUrl, status: 0, state: 'broken' }]),
      });

      expect(screen.getByText(/^did not answer$/i)).toBeInTheDocument();
    });

    it('reads a single link in the singular', () => {
      setup({ status: { ...status, links: sweep({ checked: 1 }) } });

      expect(screen.getByText(/1 outbound link checked/i)).toBeInTheDocument();
    });

    it('says when no sweep has run', () => {
      setup({ status: { ...status, links: null } });

      expect(
        screen.getByText(/have not been checked yet/i),
      ).toBeInTheDocument();
    });
  });

  describe('the queue', () => {
    it('reports every count', () => {
      setup({
        status: {
          ...status,
          queue: { waiting: 1, pending: 2, dead: 3 },
        },
      });

      expect(countFor(/waiting/i)).toBe('1');
      expect(countFor(/^rendering$/i)).toBe('2');
      expect(countFor(/failed/i)).toBe('3');
    });

    it('marks a count with something in it as busy', () => {
      setup({ status: { ...status, queue: { ...status.queue, dead: 2 } } });

      expect(screen.getByText(/failed/i).closest('li')).toHaveAttribute(
        'data-busy',
        'true',
      );
    });

    it('leaves an empty count unmarked, since empty is the normal state', () => {
      setup();

      expect(screen.getByText(/failed/i).closest('li')).toHaveAttribute(
        'data-busy',
        'false',
      );
    });
  });

  describe('when the service cannot be reached', () => {
    it('explains rather than erroring', () => {
      setup({ status: null });

      expect(screen.getByText(/served from storage/i)).toBeInTheDocument();
    });

    it('renders no queue to read', () => {
      setup({ status: null });

      expect(screen.queryByText(/render queue/i)).not.toBeInTheDocument();
    });
  });
});

describe('stateOf', () => {
  it('is unchecked before a check has run', () => {
    expect(stateOf(null)).toBe('unchecked');
  });

  it('is current when nothing has drifted', () => {
    expect(stateOf(check())).toBe('current');
  });

  it('is queued when it drifted and a render was asked for', () => {
    expect(stateOf(check({ drifted: true, queued: true }))).toBe('queued');
  });

  it('is stale when a render was already tried and did not help', () => {
    expect(stateOf(check({ drifted: true, queued: false, stale: true }))).toBe(
      'stale',
    );
  });
});

describe('waitOf', () => {
  it('is the elapsed time less the render itself', () => {
    expect(waitOf(recordAt(renderedAt))).toBe(35_000);
  });

  it('never goes below nothing', () => {
    expect(waitOf(recordAt('x', { elapsedMs: 1_000, durationMs: 5_000 }))).toBe(
      0,
    );
  });
});

describe('renderShare', () => {
  it('is the render as a share of the whole', () => {
    expect(
      renderShare(recordAt('x', { elapsedMs: 20_000, durationMs: 5_000 })),
    ).toBe(25);
  });

  it('fills the bar when a render took no measurable time', () => {
    expect(renderShare(recordAt('x', { elapsedMs: 0, durationMs: 0 }))).toBe(
      100,
    );
  });
});

describe('the render-time chart', () => {
  /* The latest render, then the one the day before. */
  const renderedIn = (latest: number, previous: number): Service.Status =>
    withHistory([
      recordAt('2026-09-09T12:00:00.000Z', { durationMs: latest }),
      recordAt('2026-09-08T12:00:00.000Z', { durationMs: previous }),
    ]);

  it('writes out the range the bars are drawn against', () => {
    setup({
      status: renderedIn(37_923, 4696),
    });

    expect(screen.getByText('5s to 38s')).toBeInTheDocument();
  });

  it('explains a spread wide enough to need it', () => {
    setup({
      status: renderedIn(37_923, 4696),
    });

    expect(screen.getByText(/the machine waking/i)).toBeInTheDocument();
  });

  it('says nothing about a spread that is ordinary', () => {
    setup({
      status: renderedIn(99_922, 67_089),
    });

    expect(screen.queryByText(/the machine waking/i)).not.toBeInTheDocument();
  });
});

describe('varies', () => {
  it.each([
    {
      spread: 'a cold render beside a warm one',
      fastest: 4696,
      slowest: 37_923,
      isWide: true,
    },
    {
      spread: 'exactly twice over',
      fastest: 1000,
      slowest: 2000,
      isWide: true,
    },
    {
      spread: 'ordinary variation',
      fastest: 67_089,
      slowest: 99_922,
      isWide: false,
    },
    { spread: 'no renders to compare', fastest: 0, slowest: 0, isWide: false },
  ])('$spread', ({ fastest, slowest, isWide }) => {
    expect(varies(fastest, slowest)).toBe(isWide);
  });
});
