import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Particles } from '@/components/atoms/Particles/Particles';
import { Transition } from '@/components/atoms/Transition/Transition';
import { Ask } from '@/components/organisms/Ask/Ask';
import { Box } from '@/components/organisms/Ask/Box';
import { Mugshot } from '@/components/organisms/Mugshot/Mugshot';
import { appleWebApp, metadata, viewport } from '@/constants/metadata';
import { getStartupImages } from '@/constants/startupImages';
import { getData } from '@/data/functions/getData';
import { snapshotHome } from '@/data/snapshot/snapshot';
import { pageHome } from '@/queries/home';
import { formatMeta } from '@/utils/formatMeta';

const pageNameLower = 'home';

const generateMetadata = async (): Promise<Metadata> => {
  const { meta } = await getData(pageHome, snapshotHome);
  const { title, description, keywords } = formatMeta(meta);

  return {
    title,
    description,
    keywords,
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      title,
      description,
      siteName: title,
    },
    twitter: {
      ...metadata.twitter,
      title,
      description,
    },
    appleWebApp: {
      ...appleWebApp,
      startupImage: getStartupImages(pageNameLower),
    },
  };
};

const HomePage = async () => {
  const data = await getData(pageHome, snapshotHome);

  const { meta, mugshot, technologies } = data;
  const { title } = formatMeta(meta);

  return (
    <Transition>
      {/* Around both the prompt, in the portrait, and the box it opens. */}
      <Box>
        <main id="main" className="home grow">
          <h1 className="sr-only">{title}</h1>
          {mugshot && <Mugshot mugshot={mugshot} technologies={technologies} />}
          <Suspense>
            <Particles />
          </Suspense>
        </main>
        {/* Beside main rather than in it: the home page pins everything
            inside main to its always-dark treatment, and the panel follows
            the visitor's own scheme, as the contact page does. */}
        <Ask isDialog />
      </Box>
    </Transition>
  );
};

export default HomePage;
export { generateMetadata, viewport };

export const revalidate = 86400;
