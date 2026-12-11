import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Particles } from '@/components/atoms/Particles/Particles';
import { Transition } from '@/components/atoms/Transition/Transition';
import { Ask } from '@/components/organisms/Ask/Ask';
import { Box } from '@/components/organisms/Ask/Box';
import { questionField } from '@/constants/ask';
import { domainName } from '@/constants/common';
import { metadata as shared, viewport } from '@/constants/metadata';

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  searchParams: Promise<SearchParams>;
};

const title = 'Ask about my work | Engaging Engineering';
const description =
  'Ask about my experience, or how this site was built, and get an answer with a link to each source.';

/* The answer box's form sends its field and, when an example was pressed,
   that example too, both under the same name. The button comes after the
   field in the form, so its value is the last one. */
const questionOf = (value: SearchParams[string]): string =>
  (Array.isArray(value) ? value.at(-1) : value)?.trim() ?? '';

/* One canonical address whatever was asked, and a question in the address
   is not something to index: it is whatever a visitor typed. */
const generateMetadata = async ({ searchParams }: Props): Promise<Metadata> => {
  const asked = questionOf((await searchParams)[questionField]);

  return {
    title,
    description,
    ...shared,
    alternates: { canonical: `${domainName}/ask` },
    ...(asked && { robots: { index: false, follow: true, nocache: true } }),
    openGraph: { ...shared.openGraph, title, description },
    twitter: { ...shared.twitter, title, description },
  };
};

/* The answer box on a page of its own: where the form lands without
   JavaScript, and a link to share. A question in the address fills the field
   and is never sent from here: only pressing Ask does that, so a crawler
   following a link cannot spend money. */
const AskPage = async ({ searchParams }: Props) => {
  const asked = questionOf((await searchParams)[questionField]);

  return (
    <Transition>
      <main id="main" className="contact grow">
        <h1 className="sr-only">{title}</h1>
        <Suspense>
          <Particles
            color="var(--brand-blue)"
            colorDark="var(--brand-light)"
            opacity={0.55}
            opacityDark={0.3}
          />
        </Suspense>
        <Box question={asked}>
          <Ask />
        </Box>
      </main>
    </Transition>
  );
};

export default AskPage;
export { description, generateMetadata, questionOf, title, viewport };
