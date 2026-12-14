'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition } from 'react';

import { Link } from '@/components/atoms/Link/Link';
import { useIdle } from '@/hooks/useIdle/useIdle';

type Props = {
  links: Link[];
  expand: boolean;
};

/* When Vercel regenerates the home page in the background, Next renders the
   root route as /index, so usePathname reads /index on the server and / in
   the browser. The regenerated HTML marked no link current, the browser
   marked Home current, and React threw a hydration error (#418) on every
   load until the next deploy replaced the page - which cost Best Practices
   four points whenever PageSpeed caught a regenerated copy. */
const regeneratedHome = '/index';

const isCurrent = (pathname: string | null, target: string): boolean => {
  if (!pathname) return false;

  const path = pathname === regeneratedHome ? '/' : pathname;

  if (target === '/') return path === '/';

  return path === target || path.startsWith(`${target}/`);
};

const getDirection = (
  index: number,
  currentIndex: number,
): string[] | undefined => {
  if (currentIndex === -1 || index === currentIndex) return undefined;

  return [index > currentIndex ? 'nav-forward' : 'nav-back'];
};

const List = ({ links, expand }: Props) => {
  const pathname = usePathname();
  const currentIndex = links.findIndex((link) =>
    isCurrent(pathname, link.target),
  );

  const isIdle = useIdle();

  /* Keyed on the text, since the CV's PDF and Download links share a file. */
  return (
    <ul>
      {links.map((link, index) => {
        const current = index === currentIndex;

        const item = (
          <li key={link.text}>
            {expand && current && (
              <ViewTransition name="nav-pill">
                <span className="nav-pill" aria-hidden />
              </ViewTransition>
            )}
            <Link
              link={link}
              className={expand ? 'expand' : ''}
              current={current}
              prefetch={expand && isIdle}
              transitionTypes={
                expand ? getDirection(index, currentIndex) : undefined
              }
            />
          </li>
        );

        return expand ? (
          <ViewTransition
            key={link.text}
            name={`nav-${index}`}
            default="nav-item"
          >
            {item}
          </ViewTransition>
        ) : (
          item
        );
      })}
    </ul>
  );
};

export { getDirection, isCurrent, List, regeneratedHome };
export type { Props as ListProps };
