import { Suspense } from 'react';

import { Intro } from '@/components/atoms/Intro/Intro';
import { Logo } from '@/components/atoms/Logo/Logo';
import { SkeletonCopy } from '@/components/atoms/Skeleton/Skeleton';
import { logoDarkBackground, logoLightBackground } from '@/constants/assets';
import type { Meta } from '@/queries/meta';

import { download, Nav, pdf } from '../Nav/Nav';

type Props = Pick<Meta, 'title'> & Logo & Intro;

/* Measured from the intro in Hygraph, as it renders at each viewport width:
   its column follows the viewport below md, takes half the header at md,
   follows it again at lg, and is fixed from xl. See SkeletonCopy. */
const introLines: string[][] = [
  [
    '',
    '',
    '',
    'hidden max-[538px]:flex min-[768px]:max-[1090px]:flex',
    'hidden max-[436px]:flex min-[768px]:max-[874px]:flex',
    'hidden max-[354px]:flex',
  ],
  [
    '',
    '',
    'hidden max-[618px]:flex min-[640px]:max-[658px]:flex min-[768px]:flex',
    'hidden max-[443px]:flex min-[768px]:max-[888px]:flex',
    'hidden max-[352px]:flex',
  ],
];

const HeaderSkeleton = () => (
  <div className="header">
    <h1 className="sr-only">Billy Watson</h1>
    <Logo
      logoDarkBackground={logoDarkBackground}
      logoLightBackground={logoLightBackground}
    />
    <SkeletonCopy
      paragraphs={introLines}
      size="small"
      className="gap-2 md:gap-4 lg:row-span-2"
    />
    <Nav links={[pdf, download]} label="CV" />
  </div>
);

const Header = ({
  title,
  logoDarkBackground,
  logoLightBackground,
  intro,
}: Props) => (
  <header className="header">
    <h1 className="sr-only">{title}</h1>
    <Logo
      logoDarkBackground={logoDarkBackground}
      logoLightBackground={logoLightBackground}
    />
    <div className="text-sm text-pretty lg:row-span-2 print:text-xs">
      <Suspense>
        <Intro intro={intro} />
      </Suspense>
    </div>
    <Suspense>
      <Nav links={[pdf, download]} label="CV" />
    </Suspense>
  </header>
);

export { Header, HeaderSkeleton };
export type { Props as HeaderProps };
