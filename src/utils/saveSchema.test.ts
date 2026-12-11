import { generateOutput, generateSchema } from '@gql.tada/cli-utils';

import { missingMessage, saveSchema } from './saveSchema';

vi.mock('@gql.tada/cli-utils', () => ({
  generateSchema: vi.fn<typeof import('@gql.tada/cli-utils').generateSchema>(),
  generateOutput: vi.fn<typeof import('@gql.tada/cli-utils').generateOutput>(),
}));

const endpoint = 'https://example.com/graphql';
const token = 'mock-token';

type Options = {
  hasEndpoint?: boolean;
  hasToken?: boolean;
};

const setup = ({ hasEndpoint = true, hasToken = true }: Options = {}) => {
  vi.stubEnv('HYGRAPH_ENDPOINT', hasEndpoint ? endpoint : '');
  vi.stubEnv('HYGRAPH_TOKEN', hasToken ? token : '');

  return saveSchema();
};

describe('saveSchema', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('introspects the CMS with the token in a header', async () => {
    await setup();

    expect(generateSchema).toHaveBeenNthCalledWith(1, {
      input: endpoint,
      headers: { Authorization: `Bearer ${token}` },
      output: undefined,
      tsconfig: undefined,
    });
  });

  it('writes the introspection types once the schema is saved', async () => {
    await setup();

    expect(generateOutput).toHaveBeenNthCalledWith(1, {
      output: undefined,
      tsconfig: undefined,
    });
  });

  it.each([
    { missing: 'an endpoint', options: { hasEndpoint: false } },
    { missing: 'a token', options: { hasToken: false } },
  ])('throws without $missing, generating nothing', async ({ options }) => {
    await expect(setup(options)).rejects.toThrow(missingMessage);

    expect(generateSchema).not.toHaveBeenCalled();
    expect(generateOutput).not.toHaveBeenCalled();
  });
});
