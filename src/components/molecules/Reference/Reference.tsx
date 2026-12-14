import { useId } from 'react';

import { Link } from '@/components/atoms/Link/Link';
import type { ResultOf } from '@/queries/graphql';

import type { ReferenceFragment } from './Reference.fragment';

type Reference = ResultOf<typeof ReferenceFragment>;

type Props = Reference;

const Reference = ({ person, role, company, link }: Props) => {
  const sectionId = useId();

  return (
    <section aria-labelledby={sectionId} className="qualification reference">
      <h3 id={sectionId}>{person}</h3>
      {(role || company) && (
        <p className="mt-0">
          {role}
          {role && company && ', '}
          {company}
        </p>
      )}
      {link && <Link link={link} />}
    </section>
  );
};

export { Reference };
export type { Props as ReferenceProps };
