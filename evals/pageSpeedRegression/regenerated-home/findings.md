- **Live, Lighthouse 13.6.0, best practices on `https://www.engaging.engineering/`:**
  96 on both strategies. `errors-in-console` fails with the same minified React
  error #418 as the report. An ordinary browser shows it too, on every load.
- **react.dev/errors/418:** "Hydration failed because the server rendered HTML
  didn't match the client."
- **This commit, `pnpm build` then `pnpm start`:** Lighthouse passes every
  best-practices audit on `/`, on both strategies. No #418 in the console. A
  dev server (`pnpm dev`) shows no hydration warning either.
- **Live `/cv`:** passes. Its HTML has `aria-current="page"` on the CV link
  and the nav pill span.
- **Live headers for `/`:** `x-vercel-cache: HIT`, `x-nextjs-prerender: 1`,
  `age: 78971`. The last production deploy was on 2026-11-30, two days before
  the measurement, and the page is set to revalidate daily.
- **Live HTML against the local build's HTML for `/`, scripts and attributes
  stripped:** the only difference is in the site nav. The local build has
  `<span aria-hidden="true">` (the nav pill) before the Home link, and
  `aria-current="page"` on it. The live HTML has neither.
- **The route segment path in each page's RSC payload:** live `/` has
  `"c":["","index"]`. The local build's `/` has `"c":["",""]`. Live `/cv` has
  `"c":["","cv"]`.
- **`git log --since=2026-11-02` on main:** a Next.js bump from 16.4.4 to
  16.4.5, a stable anchor id on each CV role, the move to Node 26, dependency
  bumps, and the November README table. Nothing touches the nav.
