import { graphql } from '../../../queries/graphql.ts';

const QualificationFragment = graphql(`
  fragment Qualification on Qualification @_unmask {
    id
    institution
    dates
    description
  }
`);

export { QualificationFragment };
