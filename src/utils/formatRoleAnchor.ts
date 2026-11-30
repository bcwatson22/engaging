type Anchor = Position & {
  startDate: string;
};

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .join('-');

/* The ask box on engaging-service cites roles by linking to /cv#<anchor>, so
   these ids are a contract and have to stay stable across content edits that
   don't change the role itself. Hygraph ids would be stable too, but they're
   opaque in a URL. Company and start month alone aren't enough: two Havas
   Lynx roles both start in July 2012, so the title goes in as well. The month
   is sliced rather than parsed because Hygraph dates are always ISO
   YYYY-MM-DD, and parsing would bring the local timezone into it. */
const formatRoleAnchor = ({ company, role, startDate }: Anchor): string =>
  [slugify(company), slugify(role), startDate.slice(0, 7)].join('-');

export { formatRoleAnchor };
export type { Anchor as RoleAnchor };
