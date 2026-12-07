import { cleanup, render, screen } from '@testing-library/react';
import type { Target } from 'motion/react';
import type { Mock } from 'vitest';

import { mockCV } from '@/data/mock/cv';
import { useScrollTrigger } from '@/hooks/useScrollTrigger/useScrollTrigger';

import { Company, CompanySkeleton, type CompanyProps } from './Company';

vi.mock('@/hooks/useScrollTrigger/useScrollTrigger', () => ({
  useScrollTrigger:
    vi.fn<
      typeof import('@/hooks/useScrollTrigger/useScrollTrigger').useScrollTrigger
    >(),
}));

type UseScrollTrigger = Partial<ReturnType<typeof useScrollTrigger>>;

type SetupOptions = {
  useScrollTrigger: UseScrollTrigger;
};

const defaultScrollTrigger: UseScrollTrigger = {
  initial: { opacity: 0, y: '10px' },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0 },
};

const { company, logo, city } = mockCV.gigs[0];
const mockSectionId = 'mockSectionId';
const logoName = `${company} logo`;

const defaultProps: CompanyProps = {
  company,
  logo,
  city,
  sectionId: mockSectionId,
};

const setup = (
  options?: Partial<SetupOptions>,
  props?: Partial<CompanyProps>,
) => {
  const setupOptions: SetupOptions = {
    useScrollTrigger: defaultScrollTrigger,
    ...options,
  };

  (useScrollTrigger as Mock).mockReturnValue(setupOptions.useScrollTrigger);

  render(<Company {...defaultProps} {...props} />);
};

describe('Company', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('uses the initial values returned from useScrollTrigger for the header style', () => {
    setup();

    const { opacity, y } = defaultScrollTrigger.initial as Target;

    expect(screen.getByRole('banner')).toHaveStyle({
      opacity,
      transform: `translateY(${y})`,
    });
  });

  it('triggers as soon as any of the sticky header is in view', () => {
    setup();

    expect(useScrollTrigger).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ amount: 'some' }),
    );
  });

  it('passes isImmediate on to useScrollTrigger', () => {
    setup({}, { isImmediate: true });

    expect(useScrollTrigger).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ isImmediate: true }),
    );
  });

  describe('company', () => {
    it('renders a heading', () => {
      setup();

      expect(
        screen.getByRole('heading', { level: 3, name: company }),
      ).toBeInTheDocument();
    });
  });

  describe('city', () => {
    it('renders a paragraph', () => {
      setup();

      expect(screen.getByText(city)).toBeInTheDocument();
    });
  });

  describe('logo', () => {
    it('renders an image if defined', () => {
      setup();

      expect(screen.getByRole('img', { name: logoName })).toHaveAttribute(
        'src',
        expect.stringContaining(encodeURIComponent(logo.url)),
      );
    });

    it(`doesn't render an image if undefined`, () => {
      setup(
        {},
        {
          logo: undefined,
        },
      );

      expect(
        screen.queryByRole('img', { name: logoName }),
      ).not.toBeInTheDocument();
    });
  });

  describe('sectionId', () => {
    it('is used for the heading id value', () => {
      setup();

      expect(
        screen.getByRole('heading', { level: 3, name: company }),
      ).toHaveAttribute('id', mockSectionId);
    });
  });
});

describe('CompanySkeleton', () => {
  it('renders a skeleton state', () => {
    const { container } = render(<CompanySkeleton />);

    const numOfPulses = 3;

    expect(
      container.querySelectorAll('.skeleton[aria-hidden="true"]'),
    ).toHaveLength(numOfPulses);
  });
});
