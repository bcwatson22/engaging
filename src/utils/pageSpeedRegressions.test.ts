import type { Category, Figure, Shortfall } from './pageSpeed';
import {
  type Baseline,
  baselineOf,
  margin,
  regressionsOf,
} from './pageSpeedRegressions';

/* The table as the README publishes it, link and padding included. */
const readme = `## Performance

[PageSpeed Insights](https://pagespeed.web.dev/), 2 November 2026, Lighthouse 13.6.0:

| Page                                               | Performance | Accessibility | Best Practices | SEO |
| -------------------------------------------------- | ----------- | ------------- | -------------- | --- |
| [Home](https://www.engaging.engineering/) - mobile | 99          | 100           | 100            | 100 |
| Home - desktop                                     | 100         | 100           | 100            | 100 |
| [CV](https://www.engaging.engineering/cv) - mobile | 99          | 100           | 100            | 100 |
| CV - desktop                                       | 100         | 100           | 100            | 100 |

Mobile is the number worth quoting.
`;

const figure = (sittings: number[], min: number, max: number): Figure => ({
  sittings,
  min,
  max,
});

const steady = (value: number): Figure => figure([value, value], value, value);

const consoleError: Shortfall = {
  category: 'best-practices',
  id: 'errors-in-console',
  title: 'Browser errors were logged to the console',
  sample: 'Minified React error #418',
  runs: 6,
};

const setup = (
  scores: Partial<Record<Category, Figure>> = {},
  shortfalls: Shortfall[] = [],
  baseline: Baseline = baselineOf(readme),
) =>
  regressionsOf(
    [
      {
        page: 'Home',
        strategy: 'mobile',
        scores: {
          performance: steady(99),
          accessibility: steady(100),
          'best-practices': steady(100),
          seo: steady(100),
          ...scores,
        },
        shortfalls,
      },
    ],
    baseline,
  );

describe('baselineOf', () => {
  it('reads every row of the table, link or not', () => {
    expect(baselineOf(readme)).toEqual({
      'Home - mobile': {
        performance: 99,
        accessibility: 100,
        'best-practices': 100,
        seo: 100,
      },
      'Home - desktop': {
        performance: 100,
        accessibility: 100,
        'best-practices': 100,
        seo: 100,
      },
      'CV - mobile': {
        performance: 99,
        accessibility: 100,
        'best-practices': 100,
        seo: 100,
      },
      'CV - desktop': {
        performance: 100,
        accessibility: 100,
        'best-practices': 100,
        seo: 100,
      },
    });
  });

  it('follows the header when the columns move', () => {
    expect(
      baselineOf(`| Page | SEO | Performance |
| --- | --- | --- |
| Home - mobile | 92 | 88 |`),
    ).toEqual({ 'Home - mobile': { seo: 92, performance: 88 } });
  });

  it('skips a cell that holds no number, and a column it does not know', () => {
    expect(
      baselineOf(`| Page | Performance | Notes | SEO |
| --- | --- | --- | --- |
| Home - mobile | - | fine | |`),
    ).toEqual({ 'Home - mobile': {} });
  });

  it('ignores rows before a header and tables that are not the scores', () => {
    expect(
      baselineOf(`| Home - mobile | 50 |

| Name | Value |
| --- | --- |
| Home - mobile | 50 |`),
    ).toEqual({});
  });

  it('finds nothing in a README without the table', () => {
    expect(baselineOf('# engaging\n\nNo scores here.')).toEqual({});
  });
});

describe('regressionsOf', () => {
  it('reports a score more than two points down in every run', () => {
    expect(setup({ 'best-practices': steady(96) }, [consoleError])).toEqual([
      {
        page: 'Home',
        strategy: 'mobile',
        category: 'best-practices',
        was: 100,
        sittings: [96, 96],
        best: 96,
        shortfalls: [consoleError],
      },
    ]);
  });

  it('ignores a drop of exactly the margin', () => {
    expect(setup({ performance: steady(99 - margin) })).toEqual([]);
  });

  it('ignores a drop that one run did not show', () => {
    expect(setup({ performance: figure([94, 95], 90, 99) })).toEqual([]);
  });

  it('ignores a score that rose', () => {
    expect(setup({ performance: steady(100) })).toEqual([]);
  });

  it('keeps only the shortfalls of the category that fell', () => {
    const [regression] = setup({ performance: steady(90) }, [consoleError]);

    expect(regression!.shortfalls).toEqual([]);
  });

  it('skips a page or category the README does not publish', () => {
    expect(
      setup({ performance: steady(10) }, [], {
        'Home - mobile': { seo: 100 },
      }),
    ).toEqual([]);
    expect(setup({ performance: steady(10) }, [], {})).toEqual([]);
  });
});
