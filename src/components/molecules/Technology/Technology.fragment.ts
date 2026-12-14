import { graphql } from '../../../queries/graphql.ts';

const TechnologyFragment = graphql(`
  fragment Technology on Technology @_unmask {
    id
    name
    icon {
      id
      url(
        transformation: {
          image: { resize: { width: $techIconWidth, fit: scale } }
          document: { output: { format: webp } }
        }
      )
    }
  }
`);

export { TechnologyFragment };
