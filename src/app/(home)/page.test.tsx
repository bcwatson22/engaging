import { cleanup, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';

import { Particles } from '@/components/atoms/Particles/Particles';
import { Mugshot } from '@/components/organisms/Mugshot/Mugshot';
import { dialogId } from '@/constants/ask';
import { getStartupImages } from '@/constants/startupImages';
import { getData } from '@/data/functions/getData';
import { mockHome } from '@/data/mock/home';
import type { Home } from '@/data/types/home';
import { queryHome } from '@/queries/home';

import HomePage, { generateMetadata } from './page';

vi.mock('@/data/functions/getData', () => ({
  getData: vi.fn<typeof import('@/data/functions/getData').getData>(),
}));

vi.mock(
  import('@/components/organisms/Mugshot/Mugshot'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Mugshot:
        vi.fn<
          typeof import('@/components/organisms/Mugshot/Mugshot').Mugshot
        >(),
    };
  },
);

vi.mock('@/components/atoms/Particles/Particles', () => ({
  Particles:
    vi.fn<typeof import('@/components/atoms/Particles/Particles').Particles>(),
}));

const {
  meta: { title, description },
  mugshot,
  technologies,
} = mockHome;

const setup = async (mockedResolvedValue: Home | {} = mockHome) => {
  (getData as Mock).mockResolvedValue(mockedResolvedValue);

  return render(await (async () => await HomePage())());
};

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('has no detectable WCAG A or AA violations', async () => {
    const { container } = await setup();

    await expect(container).toHaveNoViolations();
  });

  it('calls getData', async () => {
    await setup();

    expect(getData).toHaveBeenNthCalledWith(
      1,
      queryHome,
      'homes',
      expect.objectContaining({
        technologies: expect.any(Array),
      }),
    );
  });

  it('renders a main', async () => {
    await setup();

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('renders a heading', async () => {
    await setup();

    expect(
      screen.getByRole('heading', { name: 'Engaging Engineering' }),
    ).toBeInTheDocument();
  });

  it('renders a Mugshot component', async () => {
    await setup();

    expect(Mugshot).toHaveBeenNthCalledWith(
      1,
      { mugshot, technologies },
      undefined,
    );
  });

  /* Outside main, so it follows the visitor's colour scheme rather than the
     home page's, which is always dark. */
  it('renders the answer box beside main, not in it', async () => {
    await setup();

    const dialog = screen.getByRole('dialog', { hidden: true });

    expect(dialog).toHaveAttribute('id', dialogId);
    expect(screen.getByRole('main')).not.toContainElement(dialog);
  });

  it('renders a Particles component', async () => {
    await setup();

    expect(Particles).toHaveBeenCalledTimes(1);
  });

  it('generates metadata', async () => {
    const result = await generateMetadata();

    expect(result).toEqual(expect.objectContaining({ title, description }));
  });

  it('generates a startup image per device', async () => {
    const { appleWebApp } = await generateMetadata();

    expect(appleWebApp).toEqual(
      expect.objectContaining({
        startupImage: getStartupImages('home'),
      }),
    );
  });
});
