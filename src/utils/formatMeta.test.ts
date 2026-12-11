import { siteName } from '@/constants/common';
import { mockHome } from '@/data/mock/home';
import type { Meta } from '@/queries/meta';

import { formatMeta } from './formatMeta';

const mockToday = new Date('2025-01-08');

const setup = (meta: Partial<Meta> | null = {}) =>
  formatMeta(meta && { ...mockHome.meta, ...meta });

describe('formatMeta', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(mockToday);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the title and keywords as they are', () => {
    const { title, keywords } = setup();

    expect(title).toBe(mockHome.meta.title);
    expect(keywords).toBe(mockHome.meta.keywords);
  });

  it('replaces the experience placeholder in the description', () => {
    const { description } = setup({
      description: 'Engineering with {{experience}} years',
    });

    expect(description).toBe('Engineering with 12 years');
  });

  it.each([{ description: null }, { description: '' }])(
    'leaves out a description of $description',
    ({ description }) => {
      expect(setup({ description }).description).toBeUndefined();
    },
  );

  it('falls back to the site name and no keywords without a meta', () => {
    expect(setup(null)).toEqual({
      title: siteName,
      description: undefined,
      keywords: [],
    });
  });
});
