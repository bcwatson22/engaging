import { Suspense } from 'react';

import { Bullet, BulletSkeleton } from '@/components/atoms/Bullet/Bullet';
import { Dates } from '@/components/atoms/Dates/Dates';
import {
  SkeletonHeading,
  SkeletonLine,
} from '@/components/atoms/Skeleton/Skeleton';
import type { ResultOf } from '@/queries/graphql';
import { formatRoleAnchor } from '@/utils/formatRoleAnchor';

import type { RoleFragment } from './Role.fragment';

type Role = ResultOf<typeof RoleFragment>;

type Props = Role &
  Pick<Position, 'company'> & {
    index: number;
    total: number;
  };

const getLinkClassNames = (
  index: number,
  total: number,
  hasMultiple = false,
): string => {
  switch (true) {
    case !hasMultiple:
      return '';
    case index === 0:
      return ' linker';
    case index < total:
      return ' linker linkee';
    case index === total:
      return ' linkee';
    default:
      return '';
  }
};

const RoleSkeleton = () => (
  <div className="role">
    <SkeletonHeading level="h4" className="w-56" />
    <SkeletonLine className="mt-2 mb-6 w-68" />
    {[...Array(7).keys()].map((key, index) => (
      <BulletSkeleton key={key} index={index} />
    ))}
  </div>
);

const Role = ({
  company,
  role,
  dates,
  capacity,
  bullets,
  index,
  total,
}: Props) => {
  const anchor = formatRoleAnchor({ company, role, startDate: dates[0] });
  const hasMultiple = total > 1;
  const linkClassNames = getLinkClassNames(index, total - 1, hasMultiple);

  return (
    <div id={anchor} className={`role${linkClassNames}`}>
      <h4
        className={`text-brand-blue dark:text-brand-yellow ${
          hasMultiple ? 'multiple' : ''
        }`}
      >
        {role}
      </h4>
      <div className="mb-4 flex flex-wrap print:mb-1">
        <Suspense>
          <Dates dates={dates} className="mr-2" />
        </Suspense>
        <p className="capacity">{capacity}</p>
      </div>
      <ul className="bullets">
        {bullets.map((content) => (
          <Suspense key={content.slice(0, 15)}>
            <Bullet>{content}</Bullet>
          </Suspense>
        ))}
      </ul>
    </div>
  );
};

export { Role, RoleSkeleton, getLinkClassNames };
export type { Props as RoleProps };
