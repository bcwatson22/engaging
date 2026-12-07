import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Box, useBox } from './Box';
import { Loader, type LoaderProps } from './Loader';

/* The island itself is tested on its own. Here it only has to show that it
   loaded. */
vi.mock('./Answer', () => ({
  Answer: () => <p>The answer</p>,
}));

/* Stands in for the prompt: what tells the Box the answer will be wanted. */
const Want = () => {
  const { want } = useBox();

  return (
    <button type="button" onClick={want}>
      Head for the prompt
    </button>
  );
};

const setup = (props?: Partial<LoaderProps>) => {
  const user = userEvent.setup();

  return {
    ...render(
      <Box>
        <Want />
        <Loader {...props} />
      </Box>,
    ),
    user,
  };
};

describe('Loader', () => {
  it('loads nothing until the answer is wanted', () => {
    setup();

    expect(screen.queryByText('The answer')).not.toBeInTheDocument();
  });

  /* Mounted before the box opens, so its download and first render are
     done before the entrance starts rather than during it. */
  it('loads the answer once it is wanted', async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole('button', { name: 'Head for the prompt' }),
    );

    expect(await screen.findByText('The answer')).toBeInTheDocument();
  });

  it('loads the answer straight away where it is eager', async () => {
    setup({ isEager: true });

    expect(await screen.findByText('The answer')).toBeInTheDocument();
  });
});
