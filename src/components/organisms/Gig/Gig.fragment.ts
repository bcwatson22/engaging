import { graphql } from '../../../queries/graphql.ts';
import { CompanyFragment } from '../../molecules/Company/Company.fragment.ts';
import { RoleFragment } from '../../molecules/Role/Role.fragment.ts';

const GigFragment = graphql(
  `
    fragment Gig on Gig @_unmask {
      id
      ...Company
      roles {
        ...Role
      }
    }
  `,
  [CompanyFragment, RoleFragment],
);

export { GigFragment };
