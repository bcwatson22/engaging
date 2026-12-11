import { print } from '@0no-co/graphql.web';
import type { TadaDocumentNode } from 'gql.tada';

type CmsResponse<Result> = {
  data?: Result;
  errors?: { message: string }[];
};

/* A page's request: the query, the variables it needs, and the key of the
   list its single entry comes back in. */
type Page<Result, Variables, Key extends keyof Result> = {
  key: Key;
  query: TadaDocumentNode<Result, Variables>;
  variables: Variables;
};

type Entry<
  Result,
  Key extends keyof Result,
> = Result[Key] extends readonly (infer Item)[] ? Item : never;

/* `no-store` is deliberate. Next's autoNoCache is tripped by an Authorization
   header or a POST whenever the segment's revalidate is 0 — which is the case
   in the dynamic /api/og route. Rather than depend on that resolving
   favourably, caching is left entirely to unstable_cache in getData, which
   caches the result and so is transport- and context-independent. */
const fetchCms = async <Result, Variables>(
  query: TadaDocumentNode<Result, Variables>,
  variables: Variables,
): Promise<CmsResponse<Result>> => {
  const response = await fetch(process.env.HYGRAPH_ENDPOINT!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.HYGRAPH_TOKEN}`,
    },
    body: JSON.stringify({ query: print(query), variables }),
    cache: 'no-store',
  });

  if (!response.ok)
    throw new Error(`${response.status} ${response.statusText}`);

  return await response.json();
};

export { fetchCms };
export type { CmsResponse, Entry, Page };
