import Image from 'next/image';

import { Details } from '@/components/molecules/Details/Details';
import { Prompt } from '@/components/molecules/Prompt/Prompt';
import { Technology } from '@/components/molecules/Technology/Technology';
import { mugshot as fallback } from '@/constants/assets';
import { mugshotDimensions } from '@/constants/dimensions';
import type { ResultOf } from '@/queries/graphql';

import type { MugshotFragment } from './Mugshot.fragment';
import { Reveal } from './Reveal';
import { Technologies } from './Technologies';

type Mugshot = ResultOf<typeof MugshotFragment>;

type Props = {
  mugshot: Mugshot;
  technologies: Technology[];
};

const { width, height } = mugshotDimensions;

const sectionId = 'mugshot';
const infoId = 'mugshot-info';

/* The portrait can be missing in the CMS. The fallback is the same image,
   held for the error page. */
const Mugshot = ({
  mugshot: { heading, description, image, links },
  technologies,
}: Props) => (
  <article className="mugshot">
    <Reveal labelledBy={sectionId} controls={infoId}>
      <figure className="coupon">
        <Image
          src={(image ?? fallback.image).url}
          alt={`Portrait of ${heading}`}
          width={width}
          height={height}
          sizes={`(min-width: 480px) ${width}px, 100vw`}
          preload
          fetchPriority="high"
          loading="eager"
        />
      </figure>
      <div id={infoId} className="info">
        <h2 id={sectionId}>{heading}</h2>
        <p>{description}</p>
        <Details links={links} />
        <Prompt />
      </div>
    </Reveal>
    <Technologies>
      {technologies.map((technology) => (
        <li key={technology.id}>
          <Technology {...technology} />
        </li>
      ))}
    </Technologies>
  </article>
);

export { Mugshot };
export type { Props as MugshotProps };
