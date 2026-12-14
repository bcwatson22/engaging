import type { Link } from '@/components/atoms/Link/Link';

import { List } from './List';

type Props = {
  className?: string;
  links?: Link[];
  label?: string;
};

const home: Link = {
  target: '/',
  text: 'Home',
  icon: 'Home',
};

/* Saves the PDF in place, so the CV keeps its scroll position. /cv/download
   still downloads it for anyone who has that address, but going through it
   from here meant a page change each way, back to the top of the CV. */
const download: Link = {
  target: '/billy-watson-cv.pdf',
  text: 'Download',
  icon: 'Download',
  download: true,
};

const pdf: Link = {
  target: '/billy-watson-cv.pdf',
  text: 'PDF',
  icon: 'Document',
  newTab: true,
};

const cv: Link = {
  target: '/cv',
  text: 'CV',
  icon: 'Profile',
};

const contact: Link = {
  target: '/contact',
  text: 'Contact',
  icon: 'Pencil',
};

const motes: Link = {
  target: '/motes',
  text: 'Motes',
  icon: 'Sparkles',
};

const siteLinks: Link[] = [home, cv, contact, motes];

const Nav = ({ links = siteLinks, label = 'Site', className }: Props) => {
  const isSite = links === siteLinks;

  return (
    <nav
      aria-label={label}
      className={`${isSite ? 'site-nav' : 'nav'} print:hidden${className ? ` ${className}` : ''}`}
    >
      <List links={links} expand={isSite} />
    </nav>
  );
};

export { contact, cv, download, home, motes, Nav, pdf, siteLinks };
