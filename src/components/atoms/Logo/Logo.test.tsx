import { cleanup, render, screen, within } from '@testing-library/react';

import {
  logoDarkBackground as fallbackDark,
  logoLightBackground as fallbackLight,
} from '@/constants/assets';
import { mockCV } from '@/data/mock/cv';

import { Logo, alt } from './Logo';

const { logoLightBackground, logoDarkBackground } = mockCV;

const defaultProps: Logo = {
  logoLightBackground,
  logoDarkBackground,
};

const setup = (props?: Partial<Logo>) =>
  render(<Logo {...defaultProps} {...props} />);

describe('Logo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders an image for screen', () => {
    setup();

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent(logoLightBackground.url)),
    );
  });

  it('renders an image for print', () => {
    setup();

    const figure = screen.getByRole('figure');

    expect(figure).toHaveAttribute(
      'style',
      expect.stringContaining(logoLightBackground.url),
    );

    expect(within(figure).getByText(alt)).toBeInTheDocument();
  });

  it('falls back to the held logos when the CMS has none', () => {
    const { container } = setup({
      logoLightBackground: null,
      logoDarkBackground: null,
    });

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute(
      'src',
      expect.stringContaining(encodeURIComponent(fallbackLight.url)),
    );
    expect(
      container.querySelector('source[media="(prefers-color-scheme: dark)"]'),
    ).toHaveAttribute(
      'srcset',
      expect.stringContaining(encodeURIComponent(fallbackDark.url)),
    );
  });
});
