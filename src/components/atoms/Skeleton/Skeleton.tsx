const label = 'Loading...';

type Props = {
  className?: string;
  level?: 'h1' | 'h2' | 'h3' | 'h4';
  numOfLines?: number;
  size?: 'base' | 'small';
};

const Skeleton = ({ className }: Props) => (
  <div
    className={`skeleton${className ? ' ' + className : ''}`}
    aria-hidden="true"
  />
);

const SkeletonStatus = () => <output className="sr-only">{label}</output>;

const SkeletonLine = ({ className, size = 'base' }: Props) => (
  <Skeleton
    className={`${
      size === 'small' ? 'skeleton-line-small' : 'skeleton-line-base'
    }${className ? ' ' + className : ''}`}
  />
);

const SkeletonHeading = ({ className, level = 'h2' }: Props) => (
  <Skeleton className={`${level}${className ? ' ' + className : ''}`} />
);

const SkeletonParagraph = ({
  className,
  numOfLines = 4,
  size = 'base',
}: Props) => (
  <div className={`skeleton-paragraph ${className ?? ''}`}>
    {[...Array(numOfLines - 1).keys()].map((key) => (
      <SkeletonLine key={key} size={size} />
    ))}
    <SkeletonLine size={size} />
  </div>
);

type Copy = Pick<Props, 'className' | 'size'> & {
  /* Each paragraph's lines, as the classes that say at which viewport widths
     a line shows, or '' for one that always does. */
  paragraphs: string[][];
};

const copyWidths = ['w-11/12', 'w-full', 'w-[95%]'];

/* Stands in for CMS copy line for line, so the page doesn't jump when the
   copy arrives. The line heights are the copy's own (20px small, 24px base),
   and which lines show at which widths is measured from the copy itself, so
   rewriting it changes them. */
const SkeletonCopy = ({ paragraphs, size = 'base', className }: Copy) => (
  <div className={`flex flex-col${className ? ' ' + className : ''}`}>
    {paragraphs.map((lines, paragraph) => (
      <div key={paragraph}>
        {lines.map((visibility, line) => (
          <div
            key={line}
            className={`${size === 'small' ? 'h-5' : 'h-6'} items-center ${visibility || 'flex'}`}
          >
            <SkeletonLine
              size={size}
              className={copyWidths[line % copyWidths.length]}
            />
          </div>
        ))}
      </div>
    ))}
  </div>
);

export {
  Skeleton,
  SkeletonCopy,
  SkeletonHeading,
  SkeletonLine,
  SkeletonParagraph,
  SkeletonStatus,
  label,
};
