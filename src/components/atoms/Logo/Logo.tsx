import { getImageProps, type ImageProps } from 'next/image';

import {
  logoDarkBackground as fallbackDark,
  logoLightBackground as fallbackLight,
} from '@/constants/assets';
import { personalLogoDimensions } from '@/constants/dimensions';
import type { ResultOf } from '@/queries/graphql';

import type { LogoFragment } from './Logo.fragment';

type Logo = ResultOf<typeof LogoFragment>;

const { width, height } = personalLogoDimensions;
const alt = 'Billy Watson logo';

/* Either logo can be missing in the CMS. The fallbacks are the same images,
   held for the header's loading skeleton. */
const Logo = ({ logoDarkBackground, logoLightBackground }: Logo) => {
  const { url: darkUrl } = logoDarkBackground ?? fallbackDark;
  const { url: lightUrl } = logoLightBackground ?? fallbackLight;

  const commonImageProps: ImageProps = {
    src: lightUrl,
    alt,
    width,
    height,
    preload: true,
  };
  const {
    props: { srcSet: dark },
  } = getImageProps({ ...commonImageProps, src: darkUrl });
  const {
    props: { srcSet: light, ...imageProps },
  } = getImageProps(commonImageProps);

  return (
    <>
      <picture className="screen-logo">
        <source media="print" srcSet={light} />
        <source media="(prefers-color-scheme: light)" srcSet={light} />
        <source media="(prefers-color-scheme: dark)" srcSet={dark} />
        <img
          {...imageProps}
          alt={commonImageProps.alt}
          sizes={`
            (min-width: 1024px) 352px,
            (min-width: 768px) calc(50vw - 63px),
            (min-width: 502px) ${width}px,
            calc(100vw - 54px)
          `}
        />
      </picture>
      <figure
        className="print-logo"
        style={{ backgroundImage: `url(${lightUrl})` }}
      >
        <figcaption>{alt}</figcaption>
      </figure>
    </>
  );
};

export { Logo, alt };
