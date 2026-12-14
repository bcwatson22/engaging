import NextLink from 'next/link';
import { ComponentPropsWithRef, HTMLAttributeAnchorTarget } from 'react';

import { Icon } from '@/components/atoms/Icon/Icon';
import { Skeleton, SkeletonLine } from '@/components/atoms/Skeleton/Skeleton';
import type { ResultOf } from '@/queries/graphql';

import type { LinkFragment } from './Link.fragment';

type Inner = {
  text: string;
  icon: Icon | null;
  newTab?: boolean;
};

type CmsLink = ResultOf<typeof LinkFragment>;

/* The site's own links (navigation, the contact fallback) share this shape
   without coming from the CMS, so they need no id and can use any of the
   site's icons. A CMS link's icon is optional, and one without renders as
   text alone, without the padding the icon sits in. A download link saves
   its file where it is, rather than opening it or leaving the page. */
type Link = Omit<CmsLink, 'id' | 'icon'> &
  Partial<Pick<CmsLink, 'id'>> &
  Pick<Inner, 'icon' | 'newTab'> & { download?: boolean };

type Props = {
  link: Link;
  className?: string;
  current?: boolean;
  prefetch?: boolean;
  transitionTypes?: string[];
};

type Shared = Omit<ComponentPropsWithRef<'a'>, 'href'> & {
  href: HTMLAttributeAnchorTarget;
  'data-url': string | null;
};

const LinkSkeleton = () => (
  <div className="link icon relative flex h-6 items-center">
    <Skeleton className="vector rounded-full" />
    <SkeletonLine className="ml-2 w-27" />
  </div>
);

const Inner = ({ text, icon, newTab = false }: Inner) => (
  <>
    {icon && <Icon icon={icon} className="vector" />}
    <span>
      {text}
      {newTab && <span className="sr-only"> (opens in new tab)</span>}
    </span>
  </>
);

const Link = ({
  link,
  className,
  current = false,
  prefetch,
  transitionTypes,
}: Props) => {
  const { target, text, icon, newTab = false, download = false } = link;

  const isLocal = target === '/';
  const isInternal = target.startsWith('/') && !/\.[a-z0-9]+$/i.test(target);

  let displayUrl =
    target.startsWith('tel:') || target.startsWith('mailto:') ? null : target;

  if (isLocal) displayUrl = 'engaging.engineering';

  if (target.startsWith('https://')) displayUrl = target.split('https://')[1];

  const outerProps: Shared = {
    href: target,
    className: `link${icon ? ' icon' : ''}${displayUrl ? ' url' : ''}${
      className ? ' ' + className : ''
    }`,
    'data-url': displayUrl,
    'aria-current': current ? 'page' : undefined,
    ...(newTab && { target: '_blank', rel: 'noopener noreferrer' }),
    ...(download && { download: true }),
  };

  const innerProps: Inner = {
    text,
    icon,
    newTab,
  };

  return isInternal ? (
    <NextLink
      {...outerProps}
      prefetch={prefetch}
      transitionTypes={transitionTypes}
    >
      <Inner {...innerProps} />
    </NextLink>
  ) : (
    <a {...outerProps}>
      <Inner {...innerProps} />
    </a>
  );
};

export { Link, LinkSkeleton, Inner };
export type { Props as LinkProps };
