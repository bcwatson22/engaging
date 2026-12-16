import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';

import { Markdown } from '@/components/atoms/Markdown/Markdown';
import { Particles } from '@/components/atoms/Particles/Particles';
import { Transition } from '@/components/atoms/Transition/Transition';
import { Details } from '@/components/molecules/Details/Details';
import { Header } from '@/components/molecules/Header/Header';
import { Qualification } from '@/components/molecules/Qualification/Qualification';
import { Reference } from '@/components/molecules/Reference/Reference';
import { Gig } from '@/components/organisms/Gig/Gig';
import { Section } from '@/components/organisms/Section/Section';
import {
  appleWebApp,
  metadata,
  themeColor,
  viewport,
} from '@/constants/metadata';
import { getStartupImages } from '@/constants/startupImages';
import { getData } from '@/data/functions/getData';
import { snapshotCV } from '@/data/snapshot/snapshot';
import { pageCV } from '@/queries/cv';
import { formatMeta } from '@/utils/formatMeta';

const pageNameLower = 'cv';

const generateMetadata = async (): Promise<Metadata> => {
  const { meta } = await getData(pageCV, snapshotCV);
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

const generateViewport = async (): Promise<Viewport> => ({
  ...viewport,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f9fafb' },
    {
      media: '(prefers-color-scheme: dark)',
      color: themeColor,
    },
  ],
});

const CVPage = async () => {
  const data = await getData(pageCV, snapshotCV);

  const {
    meta,
    logoDarkBackground,
    logoLightBackground,
    intro,
    aiExperience,
    address,
    contactLinks,
    gigs,
    skills,
    qualifications,
    onlineLinks,
    references,
  } = data;
  const { title } = formatMeta(meta);

  return (
    <Transition>
      <main id="main" className="cv main">
        <Suspense>
          <Particles
            color="var(--brand-blue)"
            colorDark="var(--brand-light)"
            opacity={0.55}
            opacityDark={0.3}
          />
        </Suspense>
        <div className="wrapper">
          <div className="inner">
            <Header
              title={title}
              logoDarkBackground={logoDarkBackground}
              logoLightBackground={logoLightBackground}
              intro={intro}
            />
            <div className="sections">
              <Section heading="Digits" isImmediate>
                <Details address={address} links={contactLinks} />
              </Section>
              {/* Above the jobs, for readers looking for AI work, who skim
                  the top. "Employment" says which section holds the jobs
                  once this one sits above them. engaging-service reads
                  both headings: see the contracts table in the system
                  CLAUDE.md. Its paragraphs are long enough to end on a
                  lone word, which in the PDF left "box." on a line of its
                  own; `text-pretty` balances their last lines, as the
                  intro's. */}
              <Section
                heading="AI experience"
                margin="0px"
                delay={0.1}
                className="text-pretty"
              >
                <Markdown>{aiExperience}</Markdown>
              </Section>
              <Section heading="Employment" margin="0px">
                {gigs?.map((gig, index) => (
                  <Gig
                    key={gig.id}
                    {...gig}
                    delay={index === 0 ? 0.2 : 0}
                    isImmediate={index === 0}
                  />
                ))}
              </Section>
              <Section heading="Skills">
                <Markdown>{skills}</Markdown>
              </Section>
              <Section heading="Qualifications">
                {qualifications?.map((qualification) => (
                  <Qualification key={qualification.id} {...qualification} />
                ))}
              </Section>
              <Section heading="Profile">
                <Details links={onlineLinks} />
              </Section>
              <Section heading="References" margin="0px">
                {references?.map((reference) => (
                  <Reference key={reference.id} {...reference} />
                ))}
              </Section>
            </div>
          </div>
        </div>
      </main>
    </Transition>
  );
};

export default CVPage;
export { generateMetadata, generateViewport };

export const revalidate = 86400;
