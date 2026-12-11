import { mockCV } from '@/data/mock/cv';
import { snapshotCV } from '@/data/snapshot/snapshot';
import type { CV } from '@/data/types/cv';

import { type RoleAnchor, formatRoleAnchor } from './formatRoleAnchor';

const setup = (anchor: RoleAnchor) => formatRoleAnchor(anchor);

const getAnchors = ({ gigs }: CV): string[] =>
  gigs.flatMap(({ company, roles }) =>
    roles.map(({ role, dates }) =>
      formatRoleAnchor({ company, role, startDate: dates[0] }),
    ),
  );

describe('formatRoleAnchor', () => {
  it('joins the company, title and start month as slugs', () => {
    expect(
      setup({
        company: 'Pets at Home',
        role: 'Principal Front End Engineer',
        startDate: '2024-10-01',
      }),
    ).toBe('pets-at-home-principal-front-end-engineer-2024-10');
  });

  it('drops anything that is not a letter, number or space', () => {
    expect(
      setup({
        company: 'Smith & Sons (UK)',
        role: 'Lead Dev, Front-End',
        startDate: '2019-01-01',
      }),
    ).toBe('smith-sons-uk-lead-dev-frontend-2019-01');
  });

  it('collapses stray whitespace rather than leaving empty segments', () => {
    expect(
      setup({
        company: '  IAM   Cloud ',
        role: 'Engineer',
        startDate: '2022-09-01',
      }),
    ).toBe('iam-cloud-engineer-2022-09');
  });

  /* The reason the title is in the id at all: both of these start in July
     2012 at the same company. */
  it('tells apart two roles at one company that start in the same month', () => {
    const company = 'Havas Lynx';
    const startDate = '2012-07-01';

    expect(setup({ company, role: 'Placement Developer', startDate })).toBe(
      'havas-lynx-placement-developer-2012-07',
    );
    expect(
      setup({ company, role: 'Junior Front End Developer', startDate }),
    ).toBe('havas-lynx-junior-front-end-developer-2012-07');
  });

  it.each([
    { source: 'mock', cv: mockCV },
    { source: 'snapshot', cv: snapshotCV },
  ])('gives every role in the $source CV a unique id', ({ cv }) => {
    const anchors = getAnchors(cv);

    expect(new Set(anchors).size).toBe(anchors.length);
  });
});
