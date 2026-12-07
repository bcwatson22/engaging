import { act, render } from '@testing-library/react';

import { examples } from '@/constants/ask';
import {
  changeEvent,
  storageKey,
} from '@/hooks/useMotionPreference/useMotionPreference';

import { backspace, gap, hold, keystroke, Typer } from './Typer';

type SetupOptions = {
  isPaused: boolean;
  isReduced: boolean;
};

const [first, second] = examples;

/* With every keystroke at its quickest, the time a whole question takes to
   type is the sum of its keystrokes at a random of 0. */
const typingTime = (question: string): number =>
  /* split(''), as Typer steps through by index: the examples are plain text. */
  question.split('').reduce((total, char) => total + keystroke(char, 0), 0);

const setup = (options?: Partial<SetupOptions>) => {
  const setupOptions: SetupOptions = {
    isPaused: false,
    isReduced: false,
    ...options,
  };

  window.localStorage.setItem(
    storageKey,
    setupOptions.isPaused ? 'paused' : 'running',
  );
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: setupOptions.isReduced && query.includes('reduce'),
        media: query,
      }) as MediaQueryList,
  );
  vi.spyOn(Math, 'random').mockReturnValue(0);

  const rendered = render(<Typer />);

  const typed = (): string =>
    (rendered.container.querySelector('.typed > span') as HTMLSpanElement)
      .textContent;

  const wait = (ms: number): void =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  const setPaused = (isPaused: boolean): void =>
    act(() => {
      window.localStorage.setItem(storageKey, isPaused ? 'paused' : 'running');
      window.dispatchEvent(new Event(changeEvent));
    });

  return { ...rendered, typed, wait, setPaused };
};

describe('keystroke', () => {
  it('varies from key to key', () => {
    expect(keystroke('a', 1)).toBeGreaterThan(keystroke('a', 0));
  });

  it('pauses a beat at a space', () => {
    expect(keystroke(' ', 0)).toBeGreaterThan(keystroke('a', 0));
  });

  it.each(['?', '.', ',', '!'])('pauses longer after "%s"', (char) => {
    expect(keystroke(char, 0)).toBeGreaterThan(keystroke(' ', 0));
  });
});

describe('Typer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  /* What the server renders, and so what a splash screen or a page with
     motion off shows. */
  it('starts with the first question in full', () => {
    const { typed } = setup();

    expect(typed()).toBe(first);
  });

  it('shows a caret', () => {
    const { container } = setup();

    expect(container.querySelector('.caret')).toBeInTheDocument();
  });

  it('holds the first question before deleting it', () => {
    const { typed, wait } = setup();

    wait(hold - 1);

    expect(typed()).toBe(first);
  });

  it('deletes a question a character at a time', () => {
    const { typed, wait } = setup();

    wait(hold + backspace * 2);

    expect(typed()).toBe(first.slice(0, -3));
  });

  it('types the next question a character at a time', () => {
    const { typed, wait } = setup();

    wait(hold + backspace * first.length + gap);

    expect(typed()).toBe(second.slice(0, 1));
  });

  it('finishes typing the next question', () => {
    const { typed, wait } = setup();

    wait(hold + backspace * first.length + gap + typingTime(second));

    expect(typed()).toBe(second);
  });

  it('comes back round to the first question after the last', () => {
    const { typed, wait } = setup();

    /* Each later question: typed, held, deleted, then a gap. */
    const cycle = examples
      .slice(1)
      .reduce(
        (total, question) =>
          total +
          typingTime(question) +
          hold +
          backspace * question.length +
          gap,
        hold + backspace * first.length + gap,
      );

    wait(cycle + typingTime(first));

    expect(typed()).toBe(first);
  });

  it('stays still with motion paused', () => {
    const { typed, wait } = setup({ isPaused: true });

    wait(hold * 4);

    expect(typed()).toBe(first);
  });

  it('stays still when the system asks for reduced motion', () => {
    const { typed, wait } = setup({ isReduced: true });

    wait(hold * 4);

    expect(typed()).toBe(first);
  });

  /* Paused mid-word, it would freeze half a question on screen. */
  it('shows the first question in full when paused part-way', () => {
    const { typed, wait, setPaused } = setup();

    wait(hold + backspace * 5);
    setPaused(true);

    expect(typed()).toBe(first);
  });

  it('starts again from the first question when resumed', () => {
    const { typed, wait, setPaused } = setup();

    wait(hold + backspace * 5);
    setPaused(true);
    setPaused(false);
    wait(hold - 1);

    expect(typed()).toBe(first);
  });

  it('stops typing once gone', () => {
    const { unmount } = setup();

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
