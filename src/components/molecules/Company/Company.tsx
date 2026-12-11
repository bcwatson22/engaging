'use client';

import * as m from 'motion/react-m';
import Image from 'next/image';
import { useRef } from 'react';

import {
  Skeleton,
  SkeletonHeading,
  SkeletonLine,
} from '@/components/atoms/Skeleton/Skeleton';
import { companyLogoDimensions } from '@/constants/dimensions';
import { useScrollTrigger } from '@/hooks/useScrollTrigger/useScrollTrigger';
import type { ResultOf } from '@/queries/graphql';

import type { CompanyFragment } from './Company.fragment';

type Company = Scroll &
  ResultOf<typeof CompanyFragment> & {
    sectionId: string;
  };

type Props = Company;

const { width, height } = companyLogoDimensions;

const CompanySkeleton = () => (
  <div className="company">
    <Skeleton className="company-logo bg-zinc-300 dark:bg-zinc-700" />
    <div className="company-details">
      <SkeletonHeading level="h3" className="w-32" />
      <SkeletonLine className="mt-2 w-20" />
    </div>
  </div>
);

const Company = ({
  company,
  city,
  logo,
  sectionId,
  delay,
  isImmediate,
}: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const triggerProps = useScrollTrigger({
    ref,
    delay,
    isImmediate,
    amount: 'some',
  });

  const alt = `${company} logo`;

  return (
    <m.header ref={ref} className="company" {...triggerProps}>
      {logo && (
        <>
          <figure className="company-logo screen-company-logo">
            <Image
              src={logo.url}
              alt={alt}
              width={width}
              height={height}
              sizes={`(min-width: 768px) ${width}px, 60px`}
              loading="lazy"
            />
          </figure>
          <div className="company-logo print-company-logo">
            <figure
              className="company-icon"
              style={{ backgroundImage: `url(${logo.url})` }}
            >
              <figcaption>{alt}</figcaption>
            </figure>
          </div>
        </>
      )}
      <div className="company-details">
        <h3 id={sectionId}>{company}</h3>
        <p className="mt-0">{city}</p>
      </div>
    </m.header>
  );
};

export { Company, CompanySkeleton };
export type { Props as CompanyProps };
