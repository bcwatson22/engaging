import { cleanup, render, screen } from '@testing-library/react';

import { Particles } from '@/components/atoms/Particles/Particles';
import { Status } from '@/components/organisms/Status/Status';
import { getStatus } from '@/data/functions/getStatus';
import type * as Service from '@/data/types/status';

import StatusPage, { description, generateMetadata, title } from './page';

vi.mock('@/components/atoms/Particles/Particles', () => ({
  Particles:
    vi.fn<typeof import('@/components/atoms/Particles/Particles').Particles>(),
}));

vi.mock('@/components/organisms/Status/Status', () => ({
  Status: vi.fn<typeof import('@/components/organisms/Status/Status').Status>(),
}));

vi.mock('@/data/functions/getStatus', () => ({
  getStatus: vi.fn<typeof import('@/data/functions/getStatus').getStatus>(),
}));

const status: Service.Status = {
  artifacts: { 'cv-pdf': [], 'startup-images': [] },
  integrity: { 'cv-pdf': null, 'startup-images': null },
  links: null,
  queue: { waiting: 0, pending: 0, dead: 0 },
};

const setup = async ({ result = status as Service.Status | null } = {}) => {
  vi.mocked(getStatus).mockResolvedValue(result);

  return render(await StatusPage());
};

describe('StatusPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  it('has no detectable WCAG AA violations', async () => {
    const { container } = await setup();

    await expect(container).toHaveNoViolations();
  });

  it('gives the page a heading for assistive technology', async () => {
    await setup();

    expect(
      screen.getByRole('heading', { level: 1, name: title }),
    ).toBeInTheDocument();
  });

  it('carries the same particle field as the other pages', async () => {
    await setup();

    expect(Particles).toHaveBeenCalledTimes(1);
  });

  it('passes what the service reported to the panel', async () => {
    await setup();

    expect(Status).toHaveBeenNthCalledWith(1, { status }, undefined);
  });

  it('renders with nothing to report', async () => {
    await setup({ result: null });

    expect(Status).toHaveBeenNthCalledWith(1, { status: null }, undefined);
  });

  it('describes the page for sharing', () => {
    const meta = generateMetadata();

    expect(meta.title).toBe(title);
    expect(meta.description).toBe(description);
  });

  it('keeps itself out of search results', () => {
    expect(generateMetadata().robots).toMatchObject({ index: false });
  });
});
