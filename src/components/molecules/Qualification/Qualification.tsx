import { Suspense, useId } from 'react';

import { Dates } from '@/components/atoms/Dates/Dates';
import type { ResultOf } from '@/queries/graphql';

import type { QualificationFragment } from './Qualification.fragment';

type Qualification = ResultOf<typeof QualificationFragment>;

type Props = Qualification;

const Qualification = ({ institution, dates, description }: Props) => {
  const sectionId = useId();

  return (
    <section aria-labelledby={sectionId} className="qualification">
      <h3 id={sectionId}>{institution}</h3>
      <Suspense>
        <Dates dates={dates} />
      </Suspense>
      <p className="mt-0">{description}</p>
    </section>
  );
};

export { Qualification };
export type { Props as QualificationProps };
