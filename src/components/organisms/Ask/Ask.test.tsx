import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { examples, messages, questionField } from '@/constants/ask';
import { sendAsk } from '@/data/functions/sendAsk';

import { Ask, type AskProps, builtWith } from './Ask';
import { Box } from './Box';

vi.mock('@/data/functions/sendAsk', () => ({
  sendAsk: vi.fn<typeof import('@/data/functions/sendAsk').sendAsk>(),
}));

type Options = {
  question?: string;
};

const setup = ({ question }: Options = {}, props?: Partial<AskProps>) => ({
  ...render(
    <Box question={question}>
      <Ask {...props} />
    </Box>,
  ),
  user: userEvent.setup(),
});

const form = (): HTMLFormElement =>
  screen
    .getByRole('textbox', { name: 'Your question' })
    .closest('form') as HTMLFormElement;

describe('Ask', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('on a page of its own', () => {
    it('has no detectable WCAG A or AA violations', async () => {
      const { container } = setup();

      await expect(container).toHaveNoViolations();
    });

    it('is a region named for the box', () => {
      setup();

      expect(
        screen.getByRole('region', { name: 'Ask about my work' }),
      ).toBeInTheDocument();
    });

    it('has no close button, as there is no box to close', () => {
      setup();

      expect(
        screen.queryByRole('button', { name: 'Close' }),
      ).not.toBeInTheDocument();
    });

    it('fills the field with a question from the address', () => {
      setup({ question: examples[1] });

      expect(
        screen.getByRole('textbox', { name: 'Your question' }),
      ).toHaveValue(examples[1]);
    });

    /* With the island loaded straight away here, the whole round trip works:
       the server's form, taken over, showing what the service said. */
    it('answers in place once its script has loaded', async () => {
      vi.mocked(sendAsk).mockResolvedValue({ outcome: 'disabled' });
      const { user } = setup();

      /* The island's status message is the sign it has taken over the form.
         Pressed any sooner, the form would leave for /ask by itself. */
      await screen.findByRole('status');
      await user.click(screen.getByRole('button', { name: examples[2] }));

      expect(
        await within(
          screen.getByRole('region', { name: examples[2] }),
        ).findByText(messages.disabled),
      ).toBeVisible();
    });
  });

  describe('in a box', () => {
    const open = (): void =>
      act(() =>
        (
          screen.getByRole('dialog', { hidden: true }) as HTMLDialogElement
        ).showModal(),
      );

    it('has no detectable WCAG A or AA violations', async () => {
      const { container } = setup({}, { isDialog: true });

      open();

      await expect(container).toHaveNoViolations();
    });

    it('is a dialog named for the box', () => {
      setup({}, { isDialog: true });

      open();

      expect(
        screen.getByRole('dialog', { name: 'Ask about my work' }),
      ).toBeVisible();
    });

    /* Light dismiss with no script, where the browser has it; Dialog covers
       the rest. */
    it('closes on a click outside it', () => {
      setup({}, { isDialog: true });

      expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute(
        'closedby',
        'any',
      );
    });

    /* method="dialog" is what closes it with no script. */
    it('closes from a button of its own', () => {
      setup({}, { isDialog: true });

      open();

      expect(
        screen.getByRole('button', { name: 'Close' }).closest('form'),
      ).toHaveAttribute('method', 'dialog');
    });
  });

  /* Without JavaScript, the form is the whole feature: a GET to /ask that
     fills the field there and never calls the service. */
  it('sends the question to the ask page without a script', () => {
    setup();

    expect(form()).toHaveAttribute('method', 'get');
    expect(form()).toHaveAttribute('action', '/ask');
  });

  it('sends what was typed under the name the ask page reads', () => {
    setup();

    expect(
      screen.getByRole('textbox', { name: 'Your question' }),
    ).toHaveAttribute('name', questionField);
  });

  /* The service caches answers to exactly these, so a button that sent
     anything else would be paid for on every press. */
  it.each(examples)(
    'offers "%s" as a button sending exactly that',
    (example) => {
      setup();

      const button = within(
        screen.getByRole('list', { name: 'Or try one of these' }),
      ).getByRole('button', { name: example });

      expect(button).toHaveAttribute('type', 'submit');
      expect(button).toHaveAttribute('name', questionField);
      expect(button).toHaveValue(example);
    },
  );

  /* Written for whoever is weighing up hiring Billy as much as for whoever
     is asking: what the box is, and how it stays honest. */
  it('says what the box is and how it works', () => {
    setup();

    expect(screen.getByText(/retrieval-augmented generation/)).toBeVisible();
  });

  it('says where questions go and that they are not stored', () => {
    setup();

    expect(screen.getByText(/isn't stored here/)).toBeVisible();
  });

  it.each([
    ['how it is built', /How it's built/, builtWith!.target],
    ['the CV', /^CV$/, '/cv'],
    ['the contact page', /Get in touch/, '/contact'],
  ])('offers a way on to %s', (_, name, href) => {
    setup();

    expect(
      within(screen.getByRole('navigation', { name: 'Elsewhere' })).getByRole(
        'link',
        { name },
      ),
    ).toHaveAttribute('href', href);
  });

  /* The service's README is on GitHub, away from the site. */
  it('opens how it is built in a new tab', () => {
    setup();

    expect(
      screen.getByRole('link', { name: /How it's built/ }),
    ).toHaveAttribute('target', '_blank');
  });
});
