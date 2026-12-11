import bundleAnalyzer from '@next/bundle-analyzer';

import { buildCsp } from './src/utils/buildCsp.ts';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/* Built in src/ so the dev-only connections have a test. */
const cspHeader = buildCsp({
  isDevelopment: process.env.NODE_ENV === 'development',
  endpoints: [
    process.env.NEXT_PUBLIC_ASK_ENDPOINT,
    process.env.NEXT_PUBLIC_CONTACT_ENDPOINT,
  ],
});

/* The CV PDF and splash screens are rendered by engaging-worker and stored in
   R2, rather than built here. The bucket's public URL is rate-limited by Cloudflare and not
   meant to be user-facing, and a custom domain would need this domain's DNS
   moved off Vercel — so it is proxied instead. Visitors see our own path,
   and Vercel's CDN absorbs the traffic so R2 is rarely hit.

   Not a secret: this is a public bucket URL. It lives here rather than in an
   env var so the config is self-contained and cannot half-work. */
const artifacts = 'https://pub-53c526b0d6a84a57afc0b459064235fd.r2.dev';

/* Directly above the object it describes. A JSDoc @type applies to the next
   declaration, so while it sat at the top of the file it was typing whichever
   constant happened to come first — which made a string of a URL read as a
   NextConfig object, and only showed up once that string was interpolated. */
/** @type {import('next').NextConfig} */
const nextConfig = {
  /* The dev server only serves its assets to the host it started on. Set
     DEV_ORIGIN in .env.local (the Mac's LAN address, e.g. 192.168.1.20) to
     open it from a phone. Read from the environment rather than hardcoded, as the
     router hands out a new one now and then and it means nothing to anyone
     else. Dev only: production never reads it. */
  allowedDevOrigins: process.env.DEV_ORIGIN ? [process.env.DEV_ORIGIN] : [],
  /* Automatic memoisation, so components stop re-rendering on identical props
     without useMemo/useCallback scattered through the tree. Stable as of Next
     16 — it was experimental before that, and is still off by default while
     build-performance data is gathered. */
  reactCompiler: true,
  experimental: {
    /* Runs the compiler as native code inside Turbopack rather than as a Babel
       pass in Node. That matters here for a reason beyond speed: the Babel
       transform needs babel-plugin-react-compiler as a dependency, which would
       reintroduce Babel to a build that moved to Turbopack precisely to be rid
       of it. The Rust port needs no such package.

       Measured on a cold cache: 6.1s with this, against 7.3s via Babel and
       6.1s with the compiler off entirely — so the memoisation is currently
       free, where Babel cost about 20% of the build.

       Still experimental, and Turbopack-only: enabling it under webpack throws
       rather than falling back. Babel remains the stable path if that changes. */
    turbopackRustReactCompiler: true,

    /* The stylesheet was the whole critical path: the document had to arrive
       and be parsed before the browser could even ask for it, and Lighthouse
       put that second request at 1,168ms on a throttled connection. Inlined,
       the styles arrive with the HTML and the chain is one deep.

       The trade is that CSS can no longer be cached apart from the document,
       so every response carries it — worth it here, where the whole app's
       styles gzip to ~8.6KB and the traffic is overwhelmingly first visits.
       Revisit if that stops being true.

       The CSP above already allows 'unsafe-inline' for style-src, so the
       generated <style> is not blocked. Production only; `next dev` keeps
       emitting <link>, so this can only be verified against a real build. */
    inlineCss: true,
  },
  /* The OG route reads this at runtime with fs, which the bundler cannot see,
     so it has to be traced in explicitly. Without it the route throws only
     once deployed. */
  outputFileTracingIncludes: {
    '/api/og': ['./src/assets/fonts/**'],
  },
  /* beforeFiles, so the proxy wins over anything left in public/. */
  rewrites: async () => ({
    beforeFiles: [
      {
        source: '/billy-watson-cv.pdf',
        destination: `${artifacts}/billy-watson-cv.pdf`,
      },
      /* The PWA splash screens, one per device profile per page. Their paths
         are unchanged, so getStartupImages still builds them the same way. */
      {
        source: '/startup-:name.png',
        destination: `${artifacts}/startup-:name.png`,
      },
    ],
    afterFiles: [],
    fallback: [],
  }),
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: cspHeader,
        },
      ],
    },
  ],
  images: {
    /* Trimmed from the default tail of [..., 2048, 3840]. Every candidate
       here is spelled out in full in the srcset of any image that ships a
       `sizes` prop, and nothing on this site is ever laid out wider than
       448px, so the retina ceiling is comfortably under 1920. */
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [120, 144, 160, 200, 240, 280, 320, 360],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'eu-west-2.graphassets.com',
      },
    ],
  },
};

export default withBundleAnalyzer(nextConfig);
