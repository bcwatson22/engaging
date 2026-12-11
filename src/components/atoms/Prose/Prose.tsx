import type { ReactNode } from 'react';

type Props = {
  text: string;
  className?: string;
};

/* The few inline marks an answer uses. Anything else, a Markdown link
   included, stays as the characters it was written with. */
const inline = /(\*\*[^*]+\*\*|`[^`]+`)/g;

const markOf = (part: string, index: number): ReactNode => {
  if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
    return <strong key={index}>{part.slice(2, -2)}</strong>;

  if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
    return <code key={index}>{part.slice(1, -1)}</code>;

  return part;
};

/* Splitting on a capturing pattern leaves an empty part either side of a
   mark at the start or end of the text, so those are dropped as it goes. */
const marksOf = (text: string): ReactNode[] =>
  text
    .split(inline)
    .reduce<ReactNode[]>(
      (marks, part, index) => (part ? [...marks, markOf(part, index)] : marks),
      [],
    );

const bullet = /^\s*(?:[-*]|\d+\.)\s+/;

const blockOf = (lines: string[], index: number): ReactNode =>
  lines.every((line) => bullet.test(line)) ? (
    <ul key={index}>
      {lines.map((line, item) => (
        <li key={item}>{marksOf(line.replace(bullet, ''))}</li>
      ))}
    </ul>
  ) : (
    <p key={index}>{marksOf(lines.join(' '))}</p>
  );

/* A block of only whitespace, such as the gap a stream leaves before its
   next paragraph arrives, has no lines and renders nothing. */
const blocksOf = (text: string): ReactNode[] =>
  text.split(/\n{2,}/).reduce<ReactNode[]>((blocks, block, index) => {
    const lines = block.split('\n').filter((line) => line.trim());

    return lines.length ? [...blocks, blockOf(lines, index)] : blocks;
  }, []);

/* Answers come back as a little Markdown: paragraphs, a list, bold and code.
   Rendered here as elements rather than through a Markdown library, for two
   reasons. A library would weigh more than the rest of the answer box. And
   this renders no links and no HTML at all, so neither an injected
   instruction nor a hallucination can put a link in front of a visitor; the
   only links are the citations, which are checked separately.

   Text still streaming in renders as it stands, so a half-written **bold**
   shows its asterisks until the closing pair arrives. */
const Prose = ({ text, className }: Props) => (
  <div className={`prose${className ? ` ${className}` : ''}`}>
    {blocksOf(text)}
  </div>
);

export { Prose };
export type { Props as ProseProps };
