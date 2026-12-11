import { graphql } from '../../../queries/graphql.ts';
import { LinkFragment } from '../../atoms/Link/Link.fragment.ts';

const ReferenceFragment = graphql(
  `
    fragment Reference on Reference @_unmask {
      id
      person
      role
      company
      link {
        ...Link
      }
    }
  `,
  [LinkFragment],
);

export { ReferenceFragment };
