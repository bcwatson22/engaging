import type {
  Category,
  Measurement,
  Shortfall,
  Strategy,
} from './pageSpeed.ts';

/* Which scores fell, decided by arithmetic before any model reads the report.

   The routine's own agent judges whether a figure moved and writes the prose,
   which is judgement. Whether a score fell far enough to send a second agent
   looking for the cause is not: it is a comparison anybody can check, so it
   is made here, the same way every month, and the agent that investigates is
   only started when this says so. */

/* More than two points, in every counted run. A single run moves by a point
   or two either way, so a drop of two can be the measurement; three points
   in the best run of both sittings is the page. */
const margin = 2;

const columns: Record<string, Category> = {
  Performance: 'performance',
  Accessibility: 'accessibility',
  'Best Practices': 'best-practices',
  SEO: 'seo',
};

/* "[Home](https://...) - mobile" and "Home - desktop" both name a row. */
const rowName = /^(?:\[([^\]]+)\]\([^)]*\)|(.+?))\s+-\s+(mobile|desktop)$/;

type Baseline = Record<string, Partial<Record<Category, number>>>;

type Regression = {
  page: string;
  strategy: Strategy;
  category: Category;
  /* The figure the README publishes. */
  was: number;
  /* Each sitting's median, and the best single run across both. */
  sittings: number[];
  best: number;
  /* The audits that cost this category points, when it is not performance.
     Performance has no shortfalls: its evidence is the metrics. */
  shortfalls: Shortfall[];
};

const keyOf = (page: string, strategy: string): string =>
  `${page} - ${strategy}`;

const cellsOf = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());

/* The scores the README's Performance table publishes, per page and strategy.
   Reads the header for the column order rather than assuming it, so a column
   moved in the README does not quietly compare the wrong figures. */
const baselineOf = (readme: string): Baseline => {
  const baseline: Baseline = {};
  let header: (Category | undefined)[] | null = null;

  for (const line of readme.split('\n')) {
    if (!line.trim().startsWith('|')) {
      header = null;
      continue;
    }

    const cells = cellsOf(line);

    if (cells[0] === 'Page') {
      header = cells.map((cell) => columns[cell]);
      continue;
    }

    const match = header && cells[0]!.match(rowName);

    if (!match) continue;

    const scores: Partial<Record<Category, number>> = {};

    header!.forEach((category, index) => {
      const value = Number(cells[index]);

      if (category && cells[index] !== '' && Number.isFinite(value))
        scores[category] = value;
    });

    baseline[keyOf(match[1] ?? match[2]!, match[3]!)] = scores;
  }

  return baseline;
};

type Measured = Pick<
  Measurement,
  'page' | 'strategy' | 'scores' | 'shortfalls'
>;

const regressionsOf = (
  measurements: Measured[],
  baseline: Baseline,
): Regression[] =>
  measurements.flatMap(({ page, strategy, scores, shortfalls }) => {
    const published = baseline[keyOf(page, strategy)] ?? {};

    return (Object.keys(scores) as Category[]).flatMap((category) => {
      const was = published[category];
      const { sittings, max } = scores[category];

      if (was === undefined || max >= was - margin) return [];

      return [
        {
          page,
          strategy,
          category,
          was,
          sittings,
          best: max,
          shortfalls: shortfalls.filter(
            (shortfall) => shortfall.category === category,
          ),
        },
      ];
    });
  });

export { baselineOf, margin, regressionsOf };
export type { Baseline, Regression };
