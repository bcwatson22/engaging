/* Imported by next.config.mjs as well as by its test, so it's loaded by Node
   directly with its types stripped: no `@/` imports and nothing beyond
   erasable TypeScript. */

type Csp = {
  isDevelopment: boolean;
  /* The browser-facing service endpoints the site's env sets, any of which
     may be missing. Only read in development. */
  endpoints: (string | undefined)[];
};

/* Where the contact form and the ask box call. Public, and hardcoded for the
   same reason the bucket URL in next.config.mjs is: an env var that is merely
   missing would produce a CSP that silently blocks both, which is worse than
   a config that cannot half-work. NEXT_PUBLIC_CONTACT_ENDPOINT and
   NEXT_PUBLIC_ASK_ENDPOINT must agree with this in production. */
const service = 'https://engaging-service.fly.dev';

/* The dev server is the exception. Working on the form or the ask box means
   running engaging-service locally, because the deployed one refuses
   localhost by design, and a CSP naming only Fly would block the local one.
   The half-working risk above doesn't apply there: a blocked request shows up
   in the console the first time it's made. Each endpoint's origin is named
   rather than allowing http://localhost:*, so the policy still lists only
   what the page calls. An endpoint that isn't an http(s) URL is left out, and
   the call to it fails on its own: `localhost:3001/ask` parses, with
   `localhost:` as its scheme and an origin of "null". */
const originOf = (endpoint: string | undefined): string[] => {
  const url = URL.parse(endpoint ?? '');

  return url?.protocol.startsWith('http') ? [url.origin] : [];
};

const connectionsFor = ({ isDevelopment, endpoints }: Csp): string[] =>
  isDevelopment
    ? [...new Set([service, ...endpoints.flatMap(originOf)])]
    : [service];

/* connect-src is spelled out rather than left to fall back to default-src:
   the form and the ask box call engaging-service cross-origin, and Vercel's
   analytics beacons are subject to this directive too, not to script-src.

   The particle field instantiates a WebAssembly module, which needs a grant in
   script-src. 'wasm-unsafe-eval' is the narrow one: 'unsafe-eval' would also
   allow eval() and Function() across the whole page, and production needs
   neither. Development is the exception, and not one we can style out: React
   uses eval() in dev for debugging features like reconstructing callstacks
   across environments, and refuses to start without it. It never does so in a
   production build, so the wider grant stops at the dev server.

   The dev server is plain HTTP, so upgrading its requests only works where the
   browser treats the host as secure, which means localhost. On a phone
   pointed at the Mac's LAN address every stylesheet and script was sent to an
   https:// that nothing answers, and the page arrived unstyled. Production is
   HTTPS end to end and keeps the upgrade. */
const buildCsp = (csp: Csp): string => {
  const scriptEval = csp.isDevelopment ? `'unsafe-eval'` : `'wasm-unsafe-eval'`;

  return [
    `default-src 'self'`,
    `script-src 'self' ${scriptEval} 'unsafe-inline' *.vercel-scripts.com *.vercel-insights.com`,
    `connect-src 'self' ${connectionsFor(csp).join(' ')} *.vercel-insights.com`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data: *.graphassets.com`,
    `font-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(csp.isDevelopment ? [] : ['upgrade-insecure-requests']),
  ]
    .map((directive) => `${directive};`)
    .join(' ');
};

export { buildCsp, service };
export type { Csp };
