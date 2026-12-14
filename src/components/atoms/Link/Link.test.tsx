import { cleanup, render, screen } from '@testing-library/react';
import NextLink from 'next/link';

import { Icon } from '@/components/atoms/Icon/Icon';
import { mockCV } from '@/data/mock/cv';

import { Link, LinkSkeleton, type LinkProps } from './Link';

vi.mock('@/components/atoms/Icon/Icon', () => ({
  Icon: vi.fn<typeof import('@/components/atoms/Icon/Icon').Icon>(),
}));

vi.mock('next/link', () => ({
  default: vi
    .fn<typeof import('next/link').default>()
    .mockImplementation(({ children }) => <>{children}</>),
}));

const mockLink = mockCV.onlineLinks[1];
const { text, target, icon } = mockLink!;

/* A route of the site's own, which NextLink handles. */
const internal: Link = { ...mockLink!, target: '/contact' };

const inNewTab: Link = { ...mockLink!, newTab: true };

const toDownload: Link = {
  ...mockLink!,
  target: '/billy-watson-cv.pdf',
  download: true,
};

const defaultProps: LinkProps = {
  link: mockLink,
};

const setup = (props?: Partial<LinkProps>) =>
  render(<Link {...defaultProps} {...props} />);

describe('Link', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  describe('link', () => {
    it('renders an anchor', () => {
      setup();

      expect(screen.getByRole('link', { name: text })).toBeInTheDocument();
    });

    it('renders an Icon component', () => {
      setup();

      expect(Icon).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ icon }),
        undefined,
      );
    });

    it(`adds 'icon' class`, () => {
      setup();

      expect(screen.getByRole('link')).toHaveClass('icon');
    });

    describe('without an icon', () => {
      const props = { link: { ...mockLink!, icon: null } };

      it(`doesn't render an Icon component`, () => {
        setup(props);

        expect(Icon).not.toHaveBeenCalled();
      });

      it(`doesn't add 'icon' class`, () => {
        setup(props);

        expect(screen.getByRole('link', { name: text })).not.toHaveClass(
          'icon',
        );
      });
    });

    describe('target', () => {
      it('is used for the href value', () => {
        setup();

        expect(screen.getByRole('link')).toHaveAttribute('href', target);
      });

      it(`doesn't render NextLink if remote`, () => {
        setup();

        expect(NextLink).not.toHaveBeenCalled();
      });

      it('renders NextLink if local', () => {
        setup({
          link: mockCV.onlineLinks[0],
        });

        expect(NextLink).toHaveBeenCalledTimes(1);
      });

      it('renders NextLink for any internal route', () => {
        setup({
          link: internal,
        });

        expect(NextLink).toHaveBeenNthCalledWith(
          1,
          expect.objectContaining({ href: internal.target }),
          undefined,
        );
      });

      it(`doesn't render NextLink for a file`, () => {
        setup({
          link: { ...mockLink!, target: '/billy-watson-cv.pdf' },
        });

        expect(NextLink).not.toHaveBeenCalled();
      });

      it('passes transitionTypes to NextLink', () => {
        const transitionTypes = ['nav-forward'];

        setup({
          link: internal,
          transitionTypes,
        });

        expect(NextLink).toHaveBeenNthCalledWith(
          1,
          expect.objectContaining({ transitionTypes }),
          undefined,
        );
      });

      it('passes prefetch to NextLink', () => {
        setup({
          link: internal,
          prefetch: true,
        });

        expect(NextLink).toHaveBeenNthCalledWith(
          1,
          expect.objectContaining({ prefetch: true }),
          undefined,
        );
      });

      describe(`when it's a URL`, () => {
        it(`adds 'url' class`, () => {
          setup();

          expect(screen.getByRole('link')).toHaveClass('url');
        });

        it('removes protocol for remote data-url value', () => {
          setup();

          expect(
            screen.getByRole('link').getAttribute('data-url'),
          ).not.toContain('http');
        });

        it('adds domain for local data-url value', () => {
          setup({
            link: mockCV.onlineLinks[0],
          });

          expect(NextLink).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
              'data-url': expect.stringContaining('engaging.engineering'),
            }),
            undefined,
          );
        });
      });

      describe(`when it's a phone number or email address`, () => {
        it(`doesn't add 'url' class`, () => {
          setup({
            link: mockCV.contactLinks[0],
          });

          expect(screen.getByRole('link')).not.toHaveClass('url');
        });

        it(`doesn't have a data-url`, () => {
          setup({
            link: mockCV.contactLinks[0],
          });

          expect(screen.getByRole('link')).not.toHaveAttribute('data-url');
        });
      });
    });
  });

  describe('current', () => {
    it('marks the link as the current page', () => {
      setup({ current: true });

      expect(screen.getByRole('link', { name: text })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it(`doesn't mark the link by default`, () => {
      setup();

      expect(screen.getByRole('link', { name: text })).not.toHaveAttribute(
        'aria-current',
      );
    });
  });

  describe('newTab', () => {
    it('opens in a new tab', () => {
      setup({ link: inNewTab });

      expect(screen.getByRole('link')).toHaveAttribute('target', '_blank');
    });

    it('cuts the new page off from this one', () => {
      setup({ link: inNewTab });

      expect(screen.getByRole('link')).toHaveAttribute(
        'rel',
        'noopener noreferrer',
      );
    });

    it('says so to a screen reader', () => {
      setup({ link: inNewTab });

      expect(
        screen.getByRole('link', {
          name: new RegExp(`^${text}\\s?\\(opens in new tab\\)$`),
        }),
      ).toBeInTheDocument();
    });

    /* Checked on the text rather than the name. jsdom trims each child's
       text when it computes a name, so it reads "LinkedIn(opens in new
       tab)", where Chrome keeps the space and reads "LinkedIn (opens in new
       tab)". The name can't hold the space here; the text can. */
    it('puts a space before saying so', () => {
      setup({ link: inNewTab });

      expect(screen.getByRole('link')).toHaveTextContent(
        `${text} (opens in new tab)`,
        { normalizeWhitespace: false },
      );
    });

    it('keeps the visible label free of trailing space', () => {
      setup({ link: inNewTab });

      const [label] = screen.getByRole('link').querySelectorAll('span');

      expect(label.firstChild).toHaveProperty('textContent', text);
      expect(label.childNodes).toHaveLength(2);
    });

    it('stays in the same tab by default', () => {
      setup();

      expect(screen.getByRole('link')).not.toHaveAttribute('target');
    });
  });

  describe('download', () => {
    it('saves the file in place', () => {
      setup({ link: toDownload });

      expect(screen.getByRole('link')).toHaveAttribute('download', '');
    });

    it(`doesn't render NextLink`, () => {
      setup({ link: toDownload });

      expect(NextLink).toHaveBeenCalledTimes(0);
    });

    it('opens the file by default', () => {
      setup();

      expect(screen.getByRole('link')).not.toHaveAttribute('download');
    });
  });

  describe('className', () => {
    it('renders if provided', () => {
      const mockClassName = 'mockClassName';

      setup({ className: mockClassName });

      expect(screen.getByRole('link', { name: text })).toHaveClass(
        mockClassName,
      );
    });
  });
});

describe('LinkSkeleton', () => {
  it('renders a skeleton state', () => {
    const { container } = render(<LinkSkeleton />);

    const numOfPulses = 2;

    expect(
      container.querySelectorAll('.skeleton[aria-hidden="true"]'),
    ).toHaveLength(numOfPulses);
  });
});
