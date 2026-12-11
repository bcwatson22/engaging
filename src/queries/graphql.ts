import { initGraphQLTada } from 'gql.tada';

import type { introspection } from './graphql-env.d.ts';

/* Result types are inferred from each query's text against the committed
   introspection, so there's no generated code to keep in step with the
   queries. Refresh both files with `pnpm schema` when the Hygraph model
   changes. Hygraph's `Date` arrives as an ISO date string. */
const graphql = initGraphQLTada<{
  introspection: introspection;
  scalars: { Date: string };
}>();

export { graphql };
export type { ResultOf, VariablesOf } from 'gql.tada';
