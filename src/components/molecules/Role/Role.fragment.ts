import { graphql } from '../../../queries/graphql.ts';

const RoleFragment = graphql(`
  fragment Role on Role @_unmask {
    id
    role
    dates
    capacity
    bullets
  }
`);

export { RoleFragment };
