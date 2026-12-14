import { graphql } from '../../../queries/graphql.ts';

const LinkFragment = graphql(`
  fragment Link on Link @_unmask {
    id
    text
    target
    icon
  }
`);

export { LinkFragment };
