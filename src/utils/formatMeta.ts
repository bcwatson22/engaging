import { siteName } from '@/constants/common';
import type { Meta } from '@/queries/meta';

import { formatExperience } from './formatExperience';

type FormattedMeta = Pick<Meta, 'title' | 'keywords'> & {
  description: string | undefined;
};

/* A page's meta is a relation Hygraph can't make required, and its
   description is optional, so either can be missing. The site's name stands
   in for a missing title. */
const formatMeta = (meta: Meta | null): FormattedMeta => ({
  title: meta?.title ?? siteName,
  description: meta?.description
    ? formatExperience(meta.description)
    : undefined,
  keywords: meta?.keywords ?? [],
});

export { formatMeta };
