import { graphql } from '../../../queries/graphql.ts';

const LogoFragment = graphql(`
  fragment Logo on Cv @_unmask {
    logoLightBackground {
      id
      url(
        transformation: {
          image: { resize: { width: $personalWidth, fit: scale } }
          document: { output: { format: webp } }
        }
      )
    }
    logoDarkBackground {
      id
      url(
        transformation: {
          image: { resize: { width: $personalWidth, fit: scale } }
          document: { output: { format: webp } }
        }
      )
    }
  }
`);

export { LogoFragment };
