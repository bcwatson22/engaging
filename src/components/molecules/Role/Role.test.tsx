import { cleanup, render, screen } from '@testing-library/react';

import { Bullet } from '@/components/atoms/Bullet/Bullet';
import { Dates } from '@/components/atoms/Dates/Dates';
import { mockCV } from '@/data/mock/cv';

import { Role, RoleSkeleton, type RoleProps, getLinkClassNames } from './Role';

vi.mock(
  import('@/components/atoms/Bullet/Bullet'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Bullet: vi.fn<typeof import('@/components/atoms/Bullet/Bullet').Bullet>(),
    };
  },
);

vi.mock('@/components/atoms/Dates/Dates', () => ({
  Dates: vi.fn<typeof import('@/components/atoms/Dates/Dates').Dates>(),
}));

const { company } = mockCV.gigs[0];
const { role, dates, capacity, bullets } = mockCV.gigs[0].roles[0];

const defaultProps: RoleProps = {
  company,
  role,
  dates,
  capacity,
  bullets,
  index: 0,
  total: 1,
};

const setup = (props?: Partial<RoleProps>) =>
  render(<Role {...defaultProps} {...props} />);

describe('Role', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  describe('role', () => {
    it('renders a heading', () => {
      setup();

      expect(
        screen.getByRole('heading', { level: 4, name: role }),
      ).toBeInTheDocument();
    });
  });

  /* The ask box on engaging-service links its citations to /cv#<id>, so the
     id has to land on the element that wraps the whole role. */
  describe('anchor', () => {
    it('ids the role by company, title and start month', () => {
      setup();

      expect(
        screen.getByRole('heading', { level: 4, name: role }).parentElement,
      ).toHaveAttribute(
        'id',
        'pets-at-home-principal-front-end-engineer-2024-10',
      );
    });

    it('gives two roles at one company starting in the same month different ids', () => {
      const started = '2012-07-01';
      const placement = 'Placement Developer';
      const junior = 'Junior Front End Developer';
      const props: Partial<RoleProps> = {
        company: 'Havas Lynx',
        dates: [started, started],
      };

      setup({ ...props, role: placement });
      setup({ ...props, role: junior });

      expect(
        screen.getByRole('heading', { level: 4, name: placement })
          .parentElement,
      ).toHaveAttribute('id', 'havas-lynx-placement-developer-2012-07');
      expect(
        screen.getByRole('heading', { level: 4, name: junior }).parentElement,
      ).toHaveAttribute('id', 'havas-lynx-junior-front-end-developer-2012-07');
    });
  });

  describe('dates', () => {
    it('renders a Dates component', () => {
      setup();

      expect(Dates).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ dates }),
        undefined,
      );
    });
  });

  describe('capacity', () => {
    it('renders a paragraph', () => {
      setup();

      expect(screen.getByText(capacity)).toBeInTheDocument();
    });
  });

  describe('bullets', () => {
    it('renders a Bullet component for each item', () => {
      setup();

      expect(Bullet).toHaveBeenCalledTimes(bullets.length);
    });
  });

  describe('total', () => {
    it(`adds 'multiple' class if higher than 1`, () => {
      setup({
        total: 2,
      });

      expect(screen.getByRole('heading', { level: 4, name: role })).toHaveClass(
        'multiple',
      );
    });
  });
});

describe('RoleSkeleton', () => {
  it('renders a skeleton state', () => {
    const { container } = render(<RoleSkeleton />);

    const numOfPulses = 9;

    expect(
      container.querySelectorAll('.skeleton[aria-hidden="true"]'),
    ).toHaveLength(numOfPulses);
  });
});

describe('getLinkClassNames', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns empty string if hasMultiple is false', () => {
    expect(getLinkClassNames(0, 5, false)).toBe('');
  });

  it('defaults hasMultiple to false when not provided', () => {
    expect(getLinkClassNames(0, 5)).toBe('');
  });

  it(`returns 'linker' if index is 0`, () => {
    expect(getLinkClassNames(0, 10, true)).toBe(' linker');
  });

  it(`returns both 'linker' and 'linkee' if index is less than total`, () => {
    expect(getLinkClassNames(5, 10, true)).toBe(' linker linkee');
  });

  it(`returns both 'linkee' if index is the same as total`, () => {
    expect(getLinkClassNames(10, 10, true)).toBe(' linkee');
  });

  it('returns empty string as default', () => {
    expect(getLinkClassNames(12, 10, true)).toBe('');
  });
});
