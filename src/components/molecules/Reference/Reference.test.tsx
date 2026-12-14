import { cleanup, render, screen } from '@testing-library/react';

import { Link } from '@/components/atoms/Link/Link';
import { mockCV } from '@/data/mock/cv';

import { Reference, type ReferenceProps } from './Reference';

vi.mock('@/components/atoms/Link/Link', () => ({
  Link: vi.fn<typeof import('@/components/atoms/Link/Link').Link>(),
}));

const defaultProps: ReferenceProps = mockCV.references[0];

const { person, role, company, link } = mockCV.references[0];

const setup = (props?: Partial<ReferenceProps>) =>
  render(<Reference {...defaultProps} {...props} />);

describe('Reference', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a section', () => {
    setup();

    expect(screen.getByRole('region', { name: person })).toBeInTheDocument();
  });

  describe('person', () => {
    it('renders a heading', () => {
      setup();

      expect(
        screen.getByRole('heading', { level: 3, name: person }),
      ).toBeInTheDocument();
    });
  });

  describe('role // company', () => {
    it('renders a paragraph', () => {
      setup();

      expect(screen.getByText(`${role}, ${company}`)).toBeInTheDocument();
    });

    it.each([
      { missing: 'role', props: { role: null }, expected: company },
      { missing: 'company', props: { company: null }, expected: role },
    ])(
      'renders only what there is without a $missing',
      ({ props, expected }) => {
        setup(props);

        expect(screen.getByText(expected).textContent).toBe(expected);
      },
    );

    it('renders no paragraph without either', () => {
      setup({ role: null, company: null });

      expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
    });
  });

  describe('link', () => {
    it('renders a Link component', () => {
      setup();

      expect(Link).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ link }),
        undefined,
      );
    });

    it('renders no Link component without a link', () => {
      setup({ link: null });

      expect(Link).not.toHaveBeenCalled();
    });
  });
});
