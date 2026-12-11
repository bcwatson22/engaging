import { render, screen } from '@testing-library/react';

import { Particles } from '@/components/atoms/Particles/Particles';
import { Ask } from '@/components/organisms/Ask/Ask';
import { Box } from '@/components/organisms/Ask/Box';
import { examples, questionField } from '@/constants/ask';
import { domainName } from '@/constants/common';
import { metadata as shared } from '@/constants/metadata';

import AskPage, {
  description,
  generateMetadata,
  questionOf,
  title,
} from './page';

vi.mock('@/components/organisms/Ask/Ask', () => ({
  Ask: vi.fn<typeof import('@/components/organisms/Ask/Ask').Ask>(),
}));

/* Passes its children through, so the page's Ask still renders and the
   question can be read off what the Box was given. */
vi.mock('@/components/organisms/Ask/Box', () => ({
  Box: vi.fn<typeof import('@/components/organisms/Ask/Box').Box>(
    ({ children }) => <>{children}</>,
  ),
}));

vi.mock('@/components/atoms/Particles/Particles', () => ({
  Particles:
    vi.fn<typeof import('@/components/atoms/Particles/Particles').Particles>(),
}));

type Params = Record<string, string | string[] | undefined>;

const propsOf = (params: Params = {}) => ({
  searchParams: Promise.resolve(params),
});

const setup = async (params?: Params) => render(await AskPage(propsOf(params)));

describe('questionOf', () => {
  it('reads a single value, trimmed', () => {
    expect(questionOf(`  ${examples[0]}  `)).toBe(examples[0]);
  });

  /* The field and a pressed example share a name, and the example comes
     last in the form, so its value is the one that was meant. */
  it('reads the last of several values', () => {
    expect(questionOf(['', examples[3]])).toBe(examples[3]);
  });

  it('reads nothing as nothing', () => {
    expect(questionOf(undefined)).toBe('');
  });

  it('reads an empty list as nothing', () => {
    expect(questionOf([])).toBe('');
  });
});

describe('AskPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('has no detectable WCAG AA violations', async () => {
    const { container } = await setup();

    await expect(container).toHaveNoViolations();
  });

  it('gives the page a heading for assistive technology', async () => {
    await setup();

    expect(
      screen.getByRole('heading', { level: 1, name: title }),
    ).toBeInTheDocument();
  });

  it('carries the same particle field as the contact page', async () => {
    await setup();

    expect(Particles).toHaveBeenCalledTimes(1);
  });

  it('renders the answer box', async () => {
    await setup();

    expect(Ask).toHaveBeenCalledTimes(1);
  });

  it('fills the box with the question from the address', async () => {
    await setup({ [questionField]: examples[1] });

    expect(Box).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ question: examples[1] }),
      undefined,
    );
  });

  it('leaves the box empty with no question in the address', async () => {
    await setup();

    expect(Box).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ question: '' }),
      undefined,
    );
  });

  describe('metadata', () => {
    it('describes the page for search and for sharing', async () => {
      const meta = await generateMetadata(propsOf());

      expect(meta.title).toBe(title);
      expect(meta.description).toBe(description);
      expect(meta.openGraph).toMatchObject({ title, description });
      expect(meta.twitter).toMatchObject({ title, description });
    });

    it('points every question at one canonical address', async () => {
      const meta = await generateMetadata(
        propsOf({ [questionField]: examples[1] }),
      );

      expect(meta.alternates?.canonical).toBe(`${domainName}/ask`);
    });

    it('leaves the page itself open to indexing', async () => {
      const meta = await generateMetadata(propsOf());

      expect(meta.robots).toEqual(shared.robots);
    });

    /* Whatever a visitor typed is not something for search to keep. */
    it('keeps a page carrying a question out of search', async () => {
      const meta = await generateMetadata(
        propsOf({ [questionField]: examples[1] }),
      );

      expect(meta.robots).toEqual({
        index: false,
        follow: true,
        nocache: true,
      });
    });
  });
});
