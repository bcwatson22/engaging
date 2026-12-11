import { graphql } from '../../../queries/graphql.ts';

const AddressFragment = graphql(`
  fragment Address on Address @_unmask {
    id
    streetAddress
    locality
    region
    countryName
    postalCode
  }
`);

export { AddressFragment };
