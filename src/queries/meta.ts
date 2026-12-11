import { graphql, type ResultOf } from './graphql.ts';

const MetaFragment = graphql(`
  fragment Meta on Meta @_unmask {
    id
    title
    description
    keywords
  }
`);

type Meta = ResultOf<typeof MetaFragment>;

export { MetaFragment };
export type { Meta };
