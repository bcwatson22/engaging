import { type Csp, buildCsp, service } from './buildCsp';

const local = 'http://localhost:3001';

const setup = ({
  isDevelopment = false,
  endpoints = [],
}: Partial<Csp> = {}): Record<string, string> =>
  Object.fromEntries(
    buildCsp({ isDevelopment, endpoints })
      .split(';')
      .map((directive) => directive.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...values] = directive.split(' ');

        return [name, values.join(' ')];
      }),
  );

describe('buildCsp', () => {
  it('ends every directive with a semicolon', () => {
    expect(buildCsp({ isDevelopment: false, endpoints: [] })).toMatch(
      /^default-src 'self'; .*; upgrade-insecure-requests;$/,
    );
  });

  it.each([
    { isDevelopment: false, scriptEval: `'wasm-unsafe-eval'` },
    { isDevelopment: true, scriptEval: `'unsafe-eval'` },
  ])(
    'grants $scriptEval in script-src when isDevelopment is $isDevelopment',
    ({ isDevelopment, scriptEval }) => {
      expect(setup({ isDevelopment })['script-src']).toBe(
        `'self' ${scriptEval} 'unsafe-inline' *.vercel-scripts.com *.vercel-insights.com`,
      );
    },
  );

  it.each([
    { isDevelopment: false, upgrades: true },
    { isDevelopment: true, upgrades: false },
  ])(
    'upgrades insecure requests only when isDevelopment is $isDevelopment',
    ({ isDevelopment, upgrades }) => {
      expect('upgrade-insecure-requests' in setup({ isDevelopment })).toBe(
        upgrades,
      );
    },
  );

  /* The point of keeping production hardcoded: a local endpoint left in an
     env file must never widen the deployed policy. */
  it('connects only to the deployed service in production, whatever the endpoints', () => {
    expect(
      setup({ endpoints: [`${local}/ask`, `${local}/contact`] })['connect-src'],
    ).toBe(`'self' ${service} *.vercel-insights.com`);
  });

  it.each([
    {
      case: 'adds a local service once for both endpoints',
      endpoints: [`${local}/ask`, `${local}/contact`],
      connections: `${service} ${local}`,
    },
    {
      case: 'adds each origin when the endpoints differ',
      endpoints: [`${local}/ask`, 'http://localhost:3002/contact'],
      connections: `${service} ${local} http://localhost:3002`,
    },
    {
      case: 'names the deployed service once when the endpoints point at it',
      endpoints: [`${service}/ask`, `${service}/contact`],
      connections: service,
    },
    {
      case: 'skips endpoints that are unset or not URLs',
      endpoints: [undefined, '', 'localhost:3001/ask'],
      connections: service,
    },
  ])('$case in development', ({ endpoints, connections }) => {
    expect(setup({ isDevelopment: true, endpoints })['connect-src']).toBe(
      `'self' ${connections} *.vercel-insights.com`,
    );
  });
});
