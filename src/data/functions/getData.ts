import { print } from '@0no-co/graphql.web';
import { unstable_cache } from 'next/cache';

import { revalidate } from '@/constants/common';
import { fetchCms, type Entry, type Page } from '@/queries/client';

const cmsTag = 'cms';
const errorMessage = 'Error trying to fetch page data:';
const emptyMessage = 'No data returned for';

const fetchData = async <Result, Variables, Key extends keyof Result & string>({
  key,
  query,
  variables,
}: Page<Result, Variables, Key>): Promise<Entry<Result, Key>> => {
  const { data, errors } = await fetchCms(query, variables);

  if (errors) throw new Error(errors.map(({ message }) => message).join(', '));

  const item = (data?.[key] as Entry<Result, Key>[] | undefined)?.[0];

  if (!item) throw new Error(`${emptyMessage} ${key}`);

  return item;
};

/* Throw inside, catch outside. If fetchData returned the fallback itself,
   unstable_cache would persist it for a full day and freeze the site on stale
   data after one transient blip. A rejection never reaches the cache-write
   path, so failures are not cached and are retried on the next request.

   keyParts must include `key`: the cache key is the callback source plus the
   parts, and the arrow body stringifies identically at both call sites, so
   ["homes"] vs ["cvs"] is the only thing stopping CV data being served to the
   home page.

   And the query and its variables: without them, adding a field to a query
   or changing an image width changed nothing that the cache could see, so
   the response cached before the change kept being served — for up to a
   day, or until the CMS webhook revalidated — without it. */
const getData = async <Result, Variables, Key extends keyof Result & string>(
  page: Page<Result, Variables, Key>,
  fallback: Entry<Result, Key>,
): Promise<Entry<Result, Key>> => {
  const { key, query, variables } = page;

  try {
    return await unstable_cache(
      () => fetchData(page),
      [key, print(query), JSON.stringify(variables)],
      {
        tags: [cmsTag],
        revalidate,
      },
    )();
  } catch (error) {
    console.error(errorMessage, error);

    return fallback;
  }
};

export { getData, fetchData, cmsTag, errorMessage, emptyMessage };
