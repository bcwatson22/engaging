import { graphql } from '../../../queries/graphql.ts';
import { LinkFragment } from '../../atoms/Link/Link.fragment.ts';

const MugshotFragment = graphql(
  `
    fragment Mugshot on Mugshot @_unmask {
      id
      image {
        id
        url(
          transformation: {
            image: { resize: { width: $mugshotWidth, fit: scale } }
            document: { output: { format: webp } }
          }
        )
      }
      heading
      description
      links {
        ...Link
      }
    }
  `,
  [LinkFragment],
);

export { MugshotFragment };
