import { cleanup, render, screen } from '@testing-library/react';

import { Company } from '@/components/molecules/Company/Company';
import { Role } from '@/components/molecules/Role/Role';
import { mockCV } from '@/data/mock/cv';

import { Gig, GigSkeleton, type GigProps } from './Gig';

vi.mock(
  import('@/components/molecules/Company/Company'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Company:
        vi.fn<
          typeof import('@/components/molecules/Company/Company').Company
        >(),
    };
  },
);

vi.mock(
  import('@/components/molecules/Role/Role'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Role: vi.fn<typeof import('@/components/molecules/Role/Role').Role>(),
    };
  },
);

const { company, logo, city, roles } = mockCV.gigs[0];

const defaultProps: GigProps = { company, logo, city, roles, delay: 0 };

const setup = (props?: Partial<GigProps>) =>
  render(<Gig {...defaultProps} {...props} />);

describe('Gig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a section', () => {
    setup();

    expect(screen.getByRole('region')).toBeInTheDocument();
  });

  describe('company // logo // city', () => {
    it('renders a Company component', () => {
      setup();

      expect(Company).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ company, logo, city }),
        undefined,
      );
    });

    it('passes isImmediate on to the Company', () => {
      setup({ isImmediate: true });

      expect(Company).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ isImmediate: true }),
        undefined,
      );
    });

    it('waits to be scrolled to by default', () => {
      setup({ isImmediate: undefined });

      expect(Company).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ isImmediate: false }),
        undefined,
      );
    });

    it('defaults to no delay when not provided', () => {
      setup({ delay: undefined });

      expect(Company).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ delay: 0 }),
        undefined,
      );
    });
  });

  describe('roles', () => {
    it('renders a Role component for each item', () => {
      setup();

      expect(Role).toHaveBeenCalledTimes(roles.length);
    });

    /* Role builds its anchor from the company, which lives on the gig. */
    it('passes the company on to each Role', () => {
      setup();

      roles.forEach((role, index) => {
        expect(Role).toHaveBeenNthCalledWith(
          index + 1,
          expect.objectContaining({ ...role, company }),
          undefined,
        );
      });
    });
  });
});

describe('GigSkeleton', () => {
  it('renders a skeleton state', () => {
    const { container } = render(<GigSkeleton />);

    const numOfPulses = 12;

    expect(
      container.querySelectorAll('.skeleton[aria-hidden="true"]'),
    ).toHaveLength(numOfPulses);
  });
});
