import { domainName } from '@/constants/common';

import sitemap, { changeFrequency } from './sitemap';

describe('sitemap', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns a sitemap', () => {
    const result = sitemap();

    expect(result).toEqual(
      expect.arrayContaining([expect.objectContaining({ changeFrequency })]),
    );
  });

  it('lists the answer box page', () => {
    expect(sitemap()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: `${domainName}/ask` }),
      ]),
    );
  });
});
