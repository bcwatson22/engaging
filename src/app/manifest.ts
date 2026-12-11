import type { MetadataRoute } from 'next';

import { themeColor } from '@/constants/metadata';
import { getData } from '@/data/functions/getData';
import { snapshotHome } from '@/data/snapshot/snapshot';
import { pageHome } from '@/queries/home';
import { formatMeta } from '@/utils/formatMeta';

const iconSizes = [192, 512];

const manifest = async (): Promise<MetadataRoute.Manifest> => {
  const { meta } = await getData(pageHome, snapshotHome);
  const { title, description } = formatMeta(meta);

  return {
    name: title,
    short_name: title,
    description,
    start_url: '/',
    display: 'standalone',
    background_color: themeColor,
    theme_color: themeColor,
    icons: iconSizes.map((size) => {
      const sizes = `${size}x${size}`;

      return {
        src: `/web-app-manifest-${sizes}.png`,
        sizes,
        type: 'image/png',
        purpose: 'maskable',
      };
    }),
  };
};

export default manifest;

/* Next parses route segment config statically, so this has to be a plain
   numeric literal here — not an import, a re-export, or arithmetic.
   86400 = one day in seconds. */
export const revalidate = 86400;
