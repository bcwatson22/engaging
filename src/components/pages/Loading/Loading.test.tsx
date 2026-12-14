import { cleanup, render, screen } from '@testing-library/react';

import { SkeletonCopy } from '@/components/atoms/Skeleton/Skeleton';
import { DetailsSkeleton } from '@/components/molecules/Details/Details';
import { HeaderSkeleton } from '@/components/molecules/Header/Header';
import { GigSkeleton } from '@/components/organisms/Gig/Gig';
import { Section } from '@/components/organisms/Section/Section';

import { Loading } from './Loading';

vi.mock(
  import('@/components/atoms/Skeleton/Skeleton'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      SkeletonCopy:
        vi.fn<
          typeof import('@/components/atoms/Skeleton/Skeleton').SkeletonCopy
        >(),
    };
  },
);

vi.mock(
  import('@/components/molecules/Details/Details'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      DetailsSkeleton:
        vi.fn<
          typeof import('@/components/molecules/Details/Details').DetailsSkeleton
        >(),
    };
  },
);

vi.mock(
  import('@/components/molecules/Header/Header'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      HeaderSkeleton:
        vi.fn<
          typeof import('@/components/molecules/Header/Header').HeaderSkeleton
        >(),
    };
  },
);

vi.mock(
  import('@/components/organisms/Gig/Gig'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      GigSkeleton:
        vi.fn<typeof import('@/components/organisms/Gig/Gig').GigSkeleton>(),
    };
  },
);

vi.mock('@/components/organisms/Section/Section', () => ({
  Section: vi
    .fn<typeof import('@/components/organisms/Section/Section').Section>()
    .mockImplementation(({ children }) => <>{children}</>),
}));

const setup = () => render(<Loading />);

describe('Loading', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a main', () => {
    setup();

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('announces that it is loading', () => {
    setup();

    expect(screen.getByRole('status')).toHaveTextContent('Loading...');
  });

  it('renders a HeaderSkeleton component', () => {
    setup();

    expect(HeaderSkeleton).toHaveBeenCalledTimes(1);
  });

  it('renders sections', () => {
    setup();

    const sections = ['Digits', 'AI experience', 'Employment'];

    for (const [index, value] of sections.entries())
      expect(Section).toHaveBeenNthCalledWith(
        index + 1,
        expect.objectContaining({ heading: value }),
        undefined,
      );
  });

  it('renders a SkeletonCopy component for the AI experience', () => {
    setup();

    expect(SkeletonCopy).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        className: 'gap-4',
        paragraphs: [expect.any(Array), expect.any(Array)],
      }),
      undefined,
    );
  });

  it('renders a DetailsSkeleton component', () => {
    setup();

    expect(DetailsSkeleton).toHaveBeenNthCalledWith(
      1,
      { hasParagraph: true },
      undefined,
    );
  });

  it('renders GigSkeleton components', () => {
    setup();

    expect(GigSkeleton).toHaveBeenCalledTimes(3);
  });
});
