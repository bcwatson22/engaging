import sharp from 'sharp';
import type { Mock } from 'vitest';

import { mugshot as fallback } from '@/constants/assets';
import { siteName } from '@/constants/common';
import { getData } from '@/data/functions/getData';
import { mockHome } from '@/data/mock/home';
import type { Home } from '@/queries/home';

import { GET, cacheControl, getImageProps } from './route';

vi.mock('@/data/functions/getData', () => ({
  getData: vi.fn<typeof import('@/data/functions/getData').getData>(),
}));

vi.mock('next/og', async () => {
  const { default: sharpMock } = await import('sharp');

  const png = await sharpMock({
    create: { width: 2, height: 2, channels: 3, background: 'black' },
  })
    .png()
    .toBuffer();

  return {
    ImageResponse: class extends Response {
      constructor() {
        super(new Uint8Array(png));
      }
    },
  };
});

const webpUrl = 'https://example.com/asset/output=format:webp/id';

const webpHome: Home = {
  ...mockHome,
  mugshot: {
    ...mockHome.mugshot,
    image: { ...mockHome.mugshot.image, url: webpUrl },
  },
  technologies: mockHome.technologies.map((item) => ({
    ...item,
    icon: { ...item.icon, url: webpUrl },
  })),
};

const pngUrl = webpUrl.replace('webp', 'png');

const setup = (home: Partial<Home> = {}) => {
  (getData as Mock).mockResolvedValue({ ...webpHome, ...home });
};

describe('dynamic Open Graph image', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setup();
  });

  it('responds with a cacheable JPEG', async () => {
    const response = await GET();

    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('cache-control')).toBe(cacheControl);

    const { format } = await sharp(
      Buffer.from(await response.arrayBuffer()),
    ).metadata();

    expect(format).toBe('jpeg');
  });

  it('rewrites asset URLs from webp to png', async () => {
    const { portrait, icons } = await getImageProps();

    expect(portrait).toBe(pngUrl);
    for (const { url } of icons) expect(url).toBe(pngUrl);
  });

  it('takes the title and heading from the CMS', async () => {
    const { title, heading } = await getImageProps();

    expect(title).toBe(mockHome.meta.title);
    expect(heading).toBe(mockHome.mugshot.heading);
  });

  it('falls back to the site name without a meta', async () => {
    setup({ meta: null });

    const { title } = await getImageProps();

    expect(title).toBe(siteName);
  });

  it('falls back to the held portrait and name without a mugshot', async () => {
    setup({ mugshot: null });

    const { portrait, heading } = await getImageProps();

    expect(portrait).toBe(fallback.image.url.replace('webp', 'png'));
    expect(heading).toBe(fallback.heading);
  });

  it('falls back to the held portrait without an image', async () => {
    setup({ mugshot: { ...mockHome.mugshot, image: null } });

    const { portrait, heading } = await getImageProps();

    expect(portrait).toBe(fallback.image.url.replace('webp', 'png'));
    expect(heading).toBe(mockHome.mugshot.heading);
  });

  it('leaves off a technology without an icon', async () => {
    const [first, ...rest] = webpHome.technologies;

    setup({ technologies: [{ ...first, icon: null }, ...rest] });

    const { icons } = await getImageProps();

    expect(icons.map(({ id }) => id)).toEqual(rest.map(({ id }) => id));
  });
});
