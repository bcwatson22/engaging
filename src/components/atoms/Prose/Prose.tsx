import type { ReactNode } from 'react';

type Props = {
  text: string;
  className?: string;
};

/* The few inline marks an answer uses. Anything else, a Markdown link
   included, stays as the characters it was written with. */
const inline = /(\*\*[^*]+\*\*|`[^`]+`)/g;

const marksOf = (text: string): ReactNode[] =>
  text
    .split(inline)
    .filter(Boolean)
    .map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
        return <strong key={index}>{part.slice(2, -2)}</strong>;

      if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
        return <code key={index}>{part.slice(1, -1)}</code>;

      return part;
    });

const bullet = /^\s*(?:[-*]|\d+\.)\s+/;

/* Answers come back as a little Markdown: paragraphs, a list, bold and code.
   Rendered here as elements rather than through a Markdown library, for two
   reasons. A library would weigh more than the rest of the answer box. And
   this renders no links and no HTML at all, so neither an injected
   instruction nor a hallucination can put a link in front of a visitor; the
   only links are the citations, which are checked separately.

   Text still streaming in renders as it stands, so a half-written **bold**
   shows its asterisks until the closing pair arrives. */
const Prose = ({ text, className }: Props) => (
  <div className={['prose', className].filter(Boolean).join(' ')}>
    {text
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .map((block, index) => {
        const lines = block.split('\n').filter((line) => line.trim());

        return lines.every((line) => bullet.test(line)) ? (
          <ul key={index}>
            {lines.map((line, item) => (
              <li key={item}>{marksOf(line.replace(bullet, ''))}</li>
            ))}
          </ul>
        ) : (
          <p key={index}>{marksOf(lines.join(' '))}</p>
        );
      })}
  </div>
);

export { Prose };
export type { Props as ProseProps };
