import { cleanup, render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';

import { Markdown } from '@/components/atoms/Markdown/Markdown';
import { Particles } from '@/components/atoms/Particles/Particles';
import { Details } from '@/components/molecules/Details/Details';
import { Header } from '@/components/molecules/Header/Header';
import { Qualification } from '@/components/molecules/Qualification/Qualification';
import { Reference } from '@/components/molecules/Reference/Reference';
import { Gig } from '@/components/organisms/Gig/Gig';
import { Section } from '@/components/organisms/Section/Section';
import { themeColor } from '@/constants/metadata';
import { getStartupImages } from '@/constants/startupImages';
import { getData } from '@/data/functions/getData';
import { mockCV } from '@/data/mock/cv';
import { pageCV, type CV } from '@/queries/cv';

import CVPage, { generateMetadata, generateViewport } from './page';

vi.mock('@/components/atoms/Markdown/Markdown', () => ({
  Markdown: vi
    .fn<typeof import('@/components/atoms/Markdown/Markdown').Markdown>()
    .mockImplementation(({ children }) => <>{children}</>),
}));

vi.mock('@/components/atoms/Particles/Particles', () => ({
  Particles:
    vi.fn<typeof import('@/components/atoms/Particles/Particles').Particles>(),
}));

vi.mock('@/data/functions/getData', () => ({
  getData: vi.fn<typeof import('@/data/functions/getData').getData>(),
}));

vi.mock(
  import('@/components/molecules/Header/Header'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Header:
        vi.fn<typeof import('@/components/molecules/Header/Header').Header>(),
    };
  },
);

vi.mock(
  import('@/components/molecules/Details/Details'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Details:
        vi.fn<
          typeof import('@/components/molecules/Details/Details').Details
        >(),
    };
  },
);

vi.mock(
  import('@/components/organisms/Gig/Gig'),
  async (importOriginal: Function) => {
    const actual = await importOriginal();
    return {
      ...actual,
      Gig: vi.fn<typeof import('@/components/organisms/Gig/Gig').Gig>(),
    };
  },
);

vi.mock('@/components/organisms/Section/Section', () => ({
  Section: vi
    .fn<typeof import('@/components/organisms/Section/Section').Section>()
    .mockImplementation(({ children }) => <>{children}</>),
}));

vi.mock('@/components/molecules/Qualification/Qualification', () => ({
  Qualification:
    vi.fn<
      typeof import('@/components/molecules/Qualification/Qualification').Qualification
    >(),
}));

vi.mock('@/components/molecules/Reference/Reference', () => ({
  Reference:
    vi.fn<
      typeof import('@/components/molecules/Reference/Reference').Reference
    >(),
}));

const {
  meta: { title, description },
  logoDarkBackground,
  logoLightBackground,
  intro,
  aiExperience,
  address,
  contactLinks,
  gigs,
  skills,
  qualifications,
  onlineLinks,
  references,
} = mockCV;

const mockToday = new Date('2025-01-08');
const expectedDescription = description.replace('{{experience}}', '12');

const setup = async (mockedResolvedValue: CV | {} = mockCV) => {
  (getData as Mock).mockResolvedValue(mockedResolvedValue);

  return render(await (async () => await CVPage())());
};

describe('CVPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(mockToday);
    cleanup();
  });

  it('carries the same particle field as the contact page', async () => {
    await setup();

    expect(Particles).toHaveBeenNthCalledWith(
      1,
      {
        color: 'var(--brand-blue)',
        colorDark: 'var(--brand-light)',
        opacity: 0.55,
        opacityDark: 0.3,
      },
      undefined,
    );
  });

  it('has no detectable WCAG AA violations', async () => {
    const { container } = await setup();

    vi.useRealTimers();

    await expect(container).toHaveNoViolations();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls getData', async () => {
    await setup();

    expect(getData).toHaveBeenNthCalledWith(
      1,
      pageCV,
      expect.objectContaining({
        logoLightBackground: expect.objectContaining({
          url: expect.any(String),
        }),
      }),
    );
  });

  it('renders a main', async () => {
    await setup();

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('renders a Header component', async () => {
    await setup();

    expect(Header).toHaveBeenNthCalledWith(
      1,
      { title, logoDarkBackground, logoLightBackground, intro },
      undefined,
    );
  });

  it('renders Section components', async () => {
    await setup();

    const sections = [
      'Digits',
      'AI experience',
      'Employment',
      'Skills',
      'Qualifications',
      'Profile',
      'References',
    ];

    for (const [index, value] of sections.entries())
      expect(Section).toHaveBeenNthCalledWith(
        index + 1,
        expect.objectContaining({ heading: value }),
        undefined,
      );
  });

  it('animates the Digits heading in on load', async () => {
    await setup();

    expect(Section).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ heading: 'Digits', isImmediate: true }),
      undefined,
    );
  });

  it('renders a Details component for contact details', async () => {
    await setup();

    expect(Details).toHaveBeenNthCalledWith(
      1,
      { address, links: contactLinks },
      undefined,
    );
  });

  it('renders Gig components', async () => {
    await setup();

    for (const [index, value] of gigs.entries())
      expect(Gig).toHaveBeenNthCalledWith(
        index + 1,
        { ...value, delay: index === 0 ? 0.2 : 0, isImmediate: index === 0 },
        undefined,
      );
  });

  it.each([
    { section: 'AI experience', call: 1, children: aiExperience },
    { section: 'skills', call: 2, children: skills },
  ])('marks up and renders $section', async ({ call, children }) => {
    await setup();

    expect(Markdown).toHaveBeenNthCalledWith(call, { children }, undefined);
  });

  it('renders Qualification components', async () => {
    await setup();

    for (const [index, value] of qualifications.entries())
      expect(Qualification).toHaveBeenNthCalledWith(
        index + 1,
        value,
        undefined,
      );
  });

  it('renders a Details component for online links', async () => {
    await setup();

    expect(Details).toHaveBeenNthCalledWith(
      2,
      { links: onlineLinks },
      undefined,
    );
  });

  it('renders Reference components', async () => {
    await setup();

    for (const [index, value] of references.entries())
      expect(Reference).toHaveBeenNthCalledWith(index + 1, value, undefined);
  });

  it('generates metadata', async () => {
    const result = await generateMetadata();

    expect(result).toEqual(
      expect.objectContaining({ title, description: expectedDescription }),
    );
    expect(expectedDescription).toContain(`over 12 years'`);
  });

  it('generates a startup image per device', async () => {
    const { appleWebApp } = await generateMetadata();

    expect(appleWebApp).toEqual(
      expect.objectContaining({
        startupImage: getStartupImages('cv'),
      }),
    );
  });

  it('generates viewport', async () => {
    const result = await generateViewport();

    expect(result).toEqual(
      expect.objectContaining({
        viewportFit: 'cover',
        themeColor: expect.arrayContaining([
          {
            media: '(prefers-color-scheme: dark)',
            color: themeColor,
          },
        ]),
      }),
    );
  });
});
