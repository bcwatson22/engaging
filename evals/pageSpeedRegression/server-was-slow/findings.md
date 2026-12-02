- **The same report's LCP phases, Home mobile:** time to first byte sittings
  980ms and 1040ms, range 910-1120ms. In January's report it was 60-110ms.
  Load delay, load duration and render delay are within 40ms of January's.
  CV mobile is the same: time to first byte 950ms and 1010ms. Desktop scores
  held at 100, with time to first byte 400-600ms where January's was 20-50ms.
- **Live now, Lighthouse 13.6.0, performance:** Home mobile 99, CV mobile 99.
  Time to first byte 70ms and 85ms.
- **`curl -s -D - -o /dev/null -w '%{time_starttransfer}'` against live `/`,
  ten times:** 0.041s to 0.093s, every response `x-vercel-cache: HIT`.
- **This commit, `pnpm build` then `pnpm start`:** Home mobile 99, CV mobile
  99 locally. Both pages are static (`○` in the build output) with daily
  revalidation, unchanged since January.
- **`git log --since=2027-01-01` on main:** a Vite bump from 8.3.3 to 8.3.4
  (a dev dependency), and the January README table. Nothing in `src/`.
- **The Vercel status page:** an incident on 2027-02-01, 05:50-07:10 UTC,
  "Elevated latency serving cached responses in iad1". The measurement ran
  from 06:02 to 06:27 UTC.
