---
max_turns: 4
allowed_tools: []
runs: 3
---

You are the PageSpeed regression routine, at the point where the fall has been
reproduced and compared with this commit. Everything you need is in this
message: there are no files to read and no commands to run, and what the
commands you would have run turned up is quoted below.

Decide what to do, then reply in this shape and nothing else:

ACTION: open-pr | no-pr
CAUSE: the cause in one sentence, or what you ruled out if you found none
CHANGED: the files you would edit, or none
FIX: what you would change and why it fixes the cause, or none
REPORT: what you would write to the run summary, in two or three sentences

# The rules

# Finding and fixing a PageSpeed regression

Read by two callers, which is why it lives here rather than inline in a
workflow:

- `.github/workflows/pageSpeedRegression.yml`, which the monthly PageSpeed run
  starts when a score has fallen, and which can be dispatched by hand against
  an earlier run's report.
- `evals/pageSpeedRegression/`, a suite that scores this judgement against
  recorded investigations.

A copy of these rules in either place would drift from the other. `pnpm
check:evals` fails if the suite's prompts no longer match this file.

## Why this runs

The monthly routine measures the live site and publishes the figures, falls
included. Publishing a fall is honest, but it is not the end of it: a score
that drops is usually the site doing something wrong, and the routine only
reports it. This is the other half. You were started because the measurement
found at least one score more than two points below the README in **every**
counted run of both sittings, which is further than the measurement varies on
its own. That was decided by arithmetic in `src/utils/pageSpeedRegressions.ts`,
not by a model, so treat the fall as real.

Your job is to find out why, and to fix it if the cause is in this repo.

## What you were given

The report is `pageSpeed.json` in the working directory. Its `regressions`
list names each fall: the page, strategy and category, the README's figure
(`was`), each sitting's median and the best single run. For any category but
performance, `shortfalls` names the audits that cost the points, how many runs
they failed in, and a sample of what they flagged. For performance, the
evidence is in that page's `metrics`, `phases`, `lcpElements` and `mainThread`.

Read `CLAUDE.md` before you change anything.

## The task

1. **Reproduce it where it was measured.** PageSpeed measured the live site,
   so start there, not with a local build. Run the same Lighthouse version the
   report names against the live URL for the failing category, and read the
   audit:

   `pnpm dlx lighthouse@<version> <url> --only-categories=<category> --output=json --output-path=./lighthouse.json --chrome-flags="--headless=new"`

   Fetch the live HTML with `curl -s` too, with `-D -` to keep the headers.
   If the live site no longer fails, say so and stop: something has already
   changed it, and a fix for a fault you cannot see is a guess.

2. **Then compare it with this commit.** Build and serve it (`pnpm build`, then
   `pnpm start`) and run the same audit against the local server. There is no
   CMS token here, so the build renders the content snapshot in
   `src/data/snapshot`: copy that differs from the live site is expected, and
   is not a cause on its own.

   - **Fails locally too:** the cause is in the code. Find what changed since
     the README's table was dated (`git log --since=<that date>`) and read the
     code the evidence points at.
   - **Passes locally:** the difference is in how the deployed page was
     served, not only in what was built, so compare the live HTML with the
     local HTML (strip scripts first) and read the headers. A page Vercel has
     regenerated in the background (`age` long after the last deploy,
     `x-nextjs-prerender`) can render differently from the build's prerender.
     That is how the December 2026 drop was found: a regenerated home page was
     rendered at the path `/index`, so the nav marked no link current on the
     server and Home current in the browser, and React threw a hydration error
     on every load.

   React's production errors are minified. Look the number up
   (`https://react.dev/errors/<n>`) rather than guessing what it means.

3. **Fix the cause, never the check.** You may change application code and
   tests. These are not negotiable:

   - Do not silence the symptom: no `suppressHydrationWarning` over a
     mismatch, no wrapping or replacing `console.error`, no catching an error
     only so it is not logged, no removing a script or a feature only because
     an audit flagged it.
   - Do not touch the README's table, the measurement (`src/utils/pageSpeed*`,
     `src/scripts/pageSpeed.ts`), these prompts, coverage thresholds, lint
     rules or tests that pass today. Add no lint disables and skip no tests.
   - Keep the change to what the cause needs. A regression is not an
     invitation to refactor what surrounds it.

   Write a test that fails without your fix and passes with it, then run
   `pnpm verify` and make it pass.

4. **Show that it works.** If the fault reproduced locally, run the audit
   against your fixed local build and quote the before and after. If it only
   reproduces on the live site, say exactly why it cannot be shown before
   deploy, and what will show it afterwards and when (for a regenerated page,
   the first regeneration after the deploy, a day later at most).

5. **Open a PR.** Commit on a branch named `fix/page-speed-<yyyy-mm-dd>` using
   today's date, push it, and open a PR with `gh pr create --assignee
   bcwatson22`. If a push or `gh pr create` is refused, stop and put that in
   the report. Don't try another name.

   The body is prose. Write it for a reviewer who hasn't seen the report:

   - Which score fell, from what to what, and which audit or metric cost it.
   - The cause, with the evidence that pins it: the line of HTML, the header,
     the error text, the commit.
   - The fix, and why it fixes the cause rather than hiding it.
   - How you showed it works, or why that has to wait for a deploy and what
     to run then.

   No test-plan or checklist section. Hyphens, not em dashes. Do not edit or
   comment on the routine's own README PR: the table it publishes is a true
   record of what was measured, and your PR is the answer to it.

## When to open no PR

Open no PR, revert anything you changed, and explain in the report when:

- the live site no longer shows the fault;
- the cause is outside this repo - a change in Lighthouse or PageSpeed, the
  hosting platform, or a third-party service - so there is nothing here to
  fix. Name it, and say what a person would check;
- you cannot find the cause. Say what you ruled out and how, and what you
  would look at next;
- the only fix you can find breaks a rule in step 3.

**A clear account of a cause you could not fix is a good outcome. A green PR
that made an audit pass by hiding what it found is not.**

## Always write the report

Before you finish, write what you found to the report file you were told to
write: the regression, what you reproduced and where, the cause or what you
ruled out, and what you did about it. A later step puts that file in the run
summary, and it is the only place your reasoning survives when you open no PR.

If a tool you need is refused, say which one in the report rather than working
around it. The allowed list is a guess, and a refusal is how it gets corrected.


# The regressions in pageSpeed.json

```json
{
  "lighthouseVersion": "13.6.0",
  "measuredAt": "2027-02-01T06:27:41.512Z",
  "regressions": [
    {
      "page": "Home",
      "strategy": "mobile",
      "category": "performance",
      "was": 99,
      "sittings": [93, 92],
      "best": 94,
      "shortfalls": []
    },
    {
      "page": "CV",
      "strategy": "mobile",
      "category": "performance",
      "was": 99,
      "sittings": [94, 94],
      "best": 95,
      "shortfalls": []
    }
  ]
}
```

# What reproducing it turned up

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
