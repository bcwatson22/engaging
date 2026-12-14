import { AddressFragment } from '../components/atoms/Address/Address.fragment.ts';
import { LinkFragment } from '../components/atoms/Link/Link.fragment.ts';
import { LogoFragment } from '../components/atoms/Logo/Logo.fragment.ts';
import { QualificationFragment } from '../components/molecules/Qualification/Qualification.fragment.ts';
import { ReferenceFragment } from '../components/molecules/Reference/Reference.fragment.ts';
import { GigFragment } from '../components/organisms/Gig/Gig.fragment.ts';
import {
  companyLogoDimensions,
  personalLogoDimensions,
} from '../constants/dimensions.ts';
import { multiply } from '../utils/multiply.ts';
import type { Page } from './client.ts';
import { graphql, type ResultOf, type VariablesOf } from './graphql.ts';
import { MetaFragment } from './meta.ts';

const queryCV = graphql(
  `
    query CV($personalWidth: Int!, $companyWidth: Int!) {
      cvs(first: 1) {
        id
        meta {
          ...Meta
        }
        ...Logo
        intro
        aiExperience
        address {
          ...Address
        }
        contactLinks {
          ...Link
        }
        gigs {
          ...Gig
        }
        skills
        qualifications {
          ...Qualification
        }
        onlineLinks {
          ...Link
        }
        references {
          ...Reference
        }
      }
    }
  `,
  [
    MetaFragment,
    LogoFragment,
    AddressFragment,
    LinkFragment,
    GigFragment,
    QualificationFragment,
    ReferenceFragment,
  ],
);

/* Twice the rendered size, for high-density screens. */
const variablesCV: VariablesOf<typeof queryCV> = {
  personalWidth: multiply(personalLogoDimensions.width),
  companyWidth: multiply(companyLogoDimensions.width),
};

type CVResult = ResultOf<typeof queryCV>;

const pageCV: Page<CVResult, VariablesOf<typeof queryCV>, 'cvs'> = {
  key: 'cvs',
  query: queryCV,
  variables: variablesCV,
};

type CV = CVResult['cvs'][number];

export { pageCV, queryCV };
export type { CV };
