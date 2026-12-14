import { graphql } from '../../../queries/graphql.ts';

const CompanyFragment = graphql(`
  fragment Company on Gig @_unmask {
    company
    logo {
      id
      url(
        transformation: {
          image: { resize: { width: $companyWidth, fit: scale } }
          document: { output: { format: webp } }
        }
      )
    }
    city
  }
`);

export { CompanyFragment };
