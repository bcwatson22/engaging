import { cleanup, render, screen } from '@testing-library/react';

import { mockHome } from '@/data/mock/home';

import { OgImage, type OgImageProps } from './OgImage';

const {
  meta: { title },
  mugshot: { heading, image },
  technologies,
} = mockHome;

const defaultProps: OgImageProps = {
  title,
  heading,
  portrait: image.url,
  icons: technologies.map(({ id, name, icon: { url } }) => ({
    id,
    name,
    url,
  })),
};

const setup = (props?: Partial<OgImageProps>) =>
  render(<OgImage {...defaultProps} {...props} />);

describe('OgImage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders image markup', () => {
    setup();

    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: `Portrait of ${heading}` }),
    ).toHaveAttribute('src', image.url);
    expect(
      screen.getByRole('heading', { level: 1, name: title }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(technologies.length);

    for (const {
      name,
      icon: { url },
    } of technologies)
      expect(screen.getByRole('img', { name })).toHaveAttribute('src', url);
  });
});
