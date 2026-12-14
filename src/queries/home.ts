import { TechnologyFragment } from '../components/molecules/Technology/Technology.fragment.ts';
import { MugshotFragment } from '../components/organisms/Mugshot/Mugshot.fragment.ts';
import {
  mugshotDimensions,
  techIconDimensions,
} from '../constants/dimensions.ts';
import { multiply } from '../utils/multiply.ts';
import type { Page } from './client.ts';
import { graphql, type ResultOf, type VariablesOf } from './graphql.ts';
import { MetaFragment } from './meta.ts';

const queryHome = graphql(
  `
    query Home($mugshotWidth: Int!, $techIconWidth: Int!) {
      homes(first: 1) {
        id
        meta {
          ...Meta
        }
        mugshot {
          ...Mugshot
        }
        technologies(first: 12) {
          ...Technology
        }
      }
    }
  `,
  [MetaFragment, MugshotFragment, TechnologyFragment],
);

/* Twice the rendered size, for high-density screens. */
const variablesHome: VariablesOf<typeof queryHome> = {
  mugshotWidth: multiply(mugshotDimensions.width),
  techIconWidth: multiply(techIconDimensions.width),
};

type HomeResult = ResultOf<typeof queryHome>;

const pageHome: Page<HomeResult, VariablesOf<typeof queryHome>, 'homes'> = {
  key: 'homes',
  query: queryHome,
  variables: variablesHome,
};

type Home = HomeResult['homes'][number];

export { pageHome, queryHome };
export type { Home };
