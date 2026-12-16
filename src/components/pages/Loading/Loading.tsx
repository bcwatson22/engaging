import {
  SkeletonCopy,
  SkeletonStatus,
} from '@/components/atoms/Skeleton/Skeleton';
import { Transition } from '@/components/atoms/Transition/Transition';
import { DetailsSkeleton } from '@/components/molecules/Details/Details';
import { HeaderSkeleton } from '@/components/molecules/Header/Header';
import { GigSkeleton } from '@/components/organisms/Gig/Gig';
import { Section } from '@/components/organisms/Section/Section';

/* Measured from the AI experience copy in Hygraph, as it renders at each
   viewport width: the section's column follows the viewport between
   breakpoints and steps at sm, md, lg and xl. It sits near the top of the
   page, so a mismatch shows as the jobs jumping when the CV arrives. */
const aiExperienceLines: string[][] = [
  [
    ...Array(5).fill(''),
    'hidden max-[983px]:flex min-[1024px]:max-[1095px]:flex',
    'hidden max-[629px]:flex min-[640px]:max-[669px]:flex min-[768px]:max-[873px]:flex',
    'hidden max-[555px]:flex min-[768px]:max-[799px]:flex',
    'hidden max-[496px]:flex',
    'hidden max-[455px]:flex',
    'hidden max-[413px]:flex',
    'hidden max-[386px]:flex',
    'hidden max-[356px]:flex',
    'hidden max-[341px]:flex',
    'hidden max-[321px]:flex',
  ],
  [
    ...Array(4).fill(''),
    'hidden max-[981px]:flex min-[1024px]:max-[1093px]:flex',
    'hidden max-[602px]:flex min-[640px]:max-[642px]:flex min-[768px]:max-[846px]:flex',
    'hidden max-[507px]:flex',
    'hidden max-[449px]:flex',
    'hidden max-[400px]:flex',
    'hidden max-[373px]:flex',
    'hidden max-[346px]:flex',
    'hidden max-[326px]:flex',
  ],
];

const Loading = () => (
  <Transition>
    <main id="main" className="cv main">
      <SkeletonStatus />
      <div className="wrapper">
        <div className="inner">
          <HeaderSkeleton />
          <div className="sections">
            <Section heading="Digits" margin="0px">
              <DetailsSkeleton hasParagraph={true} />
            </Section>
            <Section heading="AI experience" margin="0px">
              <SkeletonCopy paragraphs={aiExperienceLines} className="gap-4" />
            </Section>
            <Section heading="Employment" margin="0px">
              {[...Array(3).keys()].map((key) => (
                <GigSkeleton key={key} />
              ))}
            </Section>
          </div>
        </div>
      </div>
    </main>
  </Transition>
);

export { Loading };
