import { cleanup, render } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import type { Mock } from 'vitest';

import { Loading } from '@/components/pages/Loading/Loading';

import DownloadPage, { title } from './page';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn<typeof import('next/navigation').useRouter>(),
}));

vi.mock('@/components/pages/Loading/Loading', () => ({
  Loading: vi.fn<typeof import('@/components/pages/Loading/Loading').Loading>(),
}));

type UseRouter = Partial<ReturnType<typeof useRouter>>;

type SetupOptions = {
  useRouter: UseRouter;
};

const mockReplace = vi.fn<NonNullable<UseRouter['replace']>>();
const defaultRouter: UseRouter = { replace: mockReplace };

const setup = (options?: Partial<SetupOptions>) => {
  const setupOptions: SetupOptions = {
    useRouter: defaultRouter,
    ...options,
  };

  (useRouter as Mock).mockReturnValue(setupOptions.useRouter);

  render(<DownloadPage />);
};

describe('Loading', () => {
  beforeEach(() => {
    HTMLAnchorElement.prototype.click =
      vi.fn<typeof HTMLAnchorElement.prototype.click>();
    vi.clearAllMocks();
    cleanup();
  });

  it('renders a Loading component', () => {
    setup();

    expect(Loading).toHaveBeenCalledTimes(1);
  });

  it('creates an anchor', () => {
    const spyCreateElement = vi.spyOn(document, 'createElement');

    setup();

    expect(spyCreateElement).toHaveBeenNthCalledWith(1, 'div');
  });

  it('appends the anchor to the body', () => {
    const spyAppendChild = vi.spyOn(document.body, 'appendChild');

    setup();

    expect(spyAppendChild).toHaveBeenNthCalledWith(1, expect.any(Element));
  });

  it('clicks the anchor', () => {
    setup();

    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
  });

  it('removes the anchor from the body', () => {
    const spyRemoveChild = vi.spyOn(document.body, 'removeChild');

    setup();

    expect(spyRemoveChild).toHaveBeenCalledTimes(1);
  });

  it('takes the user back to the cv page in place of this one', () => {
    setup();

    expect(mockReplace).toHaveBeenNthCalledWith(1, '/cv');
  });

  it('logs an error message if something went wrong', async () => {
    const spyConsoleError = vi.spyOn(console, 'error');

    setup({
      useRouter: {
        replace: vi
          .fn<NonNullable<UseRouter['replace']>>()
          .mockImplementation(() => {
            throw new Error('Something went wrong');
          }),
      },
    });

    expect(spyConsoleError).toHaveBeenNthCalledWith(
      1,
      'Error downloading file:',
      expect.any(Error),
    );
  });
  it('titles the page', () => {
    setup();

    expect(document.title).toBe(title);
  });
});
