import { cleanup, render, screen } from '@testing-library/react';

import {
  Skeleton,
  SkeletonCopy,
  SkeletonHeading,
  SkeletonLine,
  SkeletonParagraph,
  SkeletonStatus,
  label,
} from './Skeleton';

const hiddenBlocks = (container: HTMLElement): NodeListOf<Element> =>
  container.querySelectorAll('.skeleton[aria-hidden="true"]');

describe('Skeleton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a block hidden from assistive technology', () => {
    const { container } = render(<Skeleton />);

    expect(hiddenBlocks(container)).toHaveLength(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  describe('className', () => {
    it('is added when provided', () => {
      const mockClassName = 'mockClassName';

      const { container } = render(<Skeleton className={mockClassName} />);

      expect(hiddenBlocks(container)[0]).toHaveClass('skeleton', mockClassName);
    });
  });
});

describe('SkeletonStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('announces loading once', () => {
    render(<SkeletonStatus />);

    expect(screen.getByRole('status')).toHaveTextContent(label);
  });
});

describe('SkeletonLine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a hidden base line', () => {
    const { container } = render(<SkeletonLine />);

    expect(hiddenBlocks(container)[0]).toHaveClass('skeleton-line-base');
  });

  it('renders a hidden small line', () => {
    const { container } = render(<SkeletonLine size="small" />);

    expect(hiddenBlocks(container)[0]).toHaveClass('skeleton-line-small');
  });
});

describe('SkeletonHeading', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a hidden heading-sized block', () => {
    const { container } = render(<SkeletonHeading />);

    expect(hiddenBlocks(container)[0]).toHaveClass('h2');
  });
});

describe('SkeletonParagraph', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a hidden line for each line asked for', () => {
    const numberOfLines = 7;

    const { container } = render(
      <SkeletonParagraph numOfLines={numberOfLines} />,
    );

    expect(hiddenBlocks(container)).toHaveLength(numberOfLines);
  });

  it('renders four lines by default', () => {
    const { container } = render(<SkeletonParagraph />);

    expect(hiddenBlocks(container)).toHaveLength(4);
  });

  describe('className', () => {
    it('renders if provided', () => {
      const mockClassName = 'mockClassName';

      const { container } = render(
        <SkeletonParagraph numOfLines={1} className={mockClassName} />,
      );

      expect(hiddenBlocks(container)[0].parentElement).toHaveClass(
        mockClassName,
      );
    });
  });
});

describe('SkeletonCopy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  const paragraphs = [['', 'hidden max-[400px]:flex'], ['']];

  const rows = (container: HTMLElement): HTMLElement[] =>
    [...hiddenBlocks(container)].map(
      (block) => block.parentElement as HTMLElement,
    );

  it('renders a hidden line for each line of each paragraph', () => {
    const { container } = render(<SkeletonCopy paragraphs={paragraphs} />);

    expect(hiddenBlocks(container)).toHaveLength(3);
    expect(container.firstElementChild?.children).toHaveLength(2);
  });

  it('renders a line that always shows as flex', () => {
    const { container } = render(<SkeletonCopy paragraphs={paragraphs} />);

    expect(rows(container)[0]).toHaveClass('flex');
  });

  it('renders a line with its visibility classes', () => {
    const { container } = render(<SkeletonCopy paragraphs={paragraphs} />);

    expect(rows(container)[1]).toHaveClass('hidden', 'max-[400px]:flex');
    expect(rows(container)[1]).not.toHaveClass('flex');
  });

  it.each([
    {
      name: 'base lines by default',
      size: undefined,
      height: 'h-6',
      line: 'skeleton-line-base',
    },
    {
      name: 'small lines',
      size: 'small' as const,
      height: 'h-5',
      line: 'skeleton-line-small',
    },
  ])(`renders $name at the copy's line height`, ({ size, height, line }) => {
    const { container } = render(
      <SkeletonCopy paragraphs={paragraphs} size={size} />,
    );

    for (const row of rows(container)) expect(row).toHaveClass(height);
    for (const block of hiddenBlocks(container))
      expect(block).toHaveClass(line);
  });

  it('renders lines at varied widths', () => {
    const { container } = render(
      <SkeletonCopy paragraphs={[['', '', '', '']]} />,
    );

    expect(
      [...hiddenBlocks(container)].map((block) =>
        ['w-11/12', 'w-full', 'w-[95%]'].find((width) =>
          block.classList.contains(width),
        ),
      ),
    ).toEqual(['w-11/12', 'w-full', 'w-[95%]', 'w-11/12']);
  });

  describe('className', () => {
    it('is added when provided', () => {
      const mockClassName = 'mockClassName';

      const { container } = render(
        <SkeletonCopy paragraphs={paragraphs} className={mockClassName} />,
      );

      expect(container.firstElementChild).toHaveClass(
        'flex-col',
        mockClassName,
      );
    });

    it('is left off when not provided', () => {
      const { container } = render(<SkeletonCopy paragraphs={paragraphs} />);

      expect(container.firstElementChild?.className).toBe('flex flex-col');
    });
  });
});
