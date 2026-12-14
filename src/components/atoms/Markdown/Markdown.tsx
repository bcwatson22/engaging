import NextLink from 'next/link';
import type { ReactElement } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';

type Markdown = {
  children: string;
};

/* Links written into CMS copy, such as the CV's "Ask about my work". They
   take the link atom's underline and hover wipe from its `link` class, but
   not the atom itself, which is built for standalone links: an icon's
   padding and, in print, its address in place of its text. `inline-link`
   fits that underline into a sentence. The site's own pages go through
   Next's router; anywhere else opens in a new tab, as the CV's other
   outbound links do. */
const components: Components = {
  a: ({ href, children }): ReactElement =>
    href?.startsWith('/') ? (
      <NextLink href={href} className="link inline-link">
        <span>{children}</span>
      </NextLink>
    ) : (
      <a
        href={href}
        className="link inline-link"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>
          {children}
          <span className="sr-only"> (opens in new tab)</span>
        </span>
      </a>
    ),
};

const Markdown = ({ children }: Markdown): ReactElement => (
  <ReactMarkdown components={components}>{children}</ReactMarkdown>
);

export { Markdown };
