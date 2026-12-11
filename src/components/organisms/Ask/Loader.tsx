'use client';

import { lazy, Suspense } from 'react';

import { useBox } from './Box';

const Answer = lazy(() =>
  import('./Answer').then(({ Answer }) => ({ default: Answer })),
);

type Props = {
  isEager?: boolean;
};

/* Fetches and mounts the answer island, the part of the box that needs
   JavaScript, so none of it is in the home page's first load.

   On the home page it waits for the Box to say someone is heading for the
   prompt, not for the box to open. Mounted on open, its download, parse and
   first render all landed inside the box's entrance and made the first one
   stutter. Mounted early, the box opens on a page with nothing left to do.

   On the /ask page the form is already on screen, so it is eager. */
const Loader = ({ isEager = false }: Props) => {
  const { isWanted } = useBox();

  return isEager || isWanted ? (
    <Suspense>
      <Answer />
    </Suspense>
  ) : null;
};

export { Loader };
export type { Props as LoaderProps };
