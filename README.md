# Engaging Engineering

[![CI](https://github.com/bcwatson22/engaging/actions/workflows/ci.yml/badge.svg)](https://github.com/bcwatson22/engaging/actions/workflows/ci.yml)
![Coverage 100%](https://img.shields.io/badge/coverage-100%25-2EBB4F?labelColor=343B42)

This is a project created with [Next](https://nextjs.org/), [Node](https://nodejs.org/en), [GraphQL](https://graphql.org/), [Vitest](https://vitest.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind](https://tailwindcss.com/) and [Motion](https://motion.dev/) - powered by [Hygraph](https://hygraph.com/), deployed and hosted with [Vercel](https://vercel.com/). Linting and formatting run on [oxlint and oxfmt](https://oxc.rs/). The [Home page](https://www.engaging.engineering/) showcases technologies and expertise offered by Engaging Engineering, the [CV page](https://www.engaging.engineering/cv) is an interactive overview of Billy Watson's vast range of skills and experience, and there is a [Contact page](https://www.engaging.engineering/contact), a [Motes](https://www.engaging.engineering/motes) demo of the WebAssembly particle field behind the Home page, and a [Status page](https://www.engaging.engineering/status) for the render pipeline.

The browser-rendered artifacts the site links to - the CV PDF and the PWA splash screens - are produced by [engaging-worker](https://github.com/bcwatson22/engaging-worker) rather than at build time. [engaging-service](https://github.com/bcwatson22/engaging-service) sits in front of it, queueing those renders and answering the contact form and the status page.

To get it running locally, run `pnpm i` (if you don't have the [pnpm](https://pnpm.io/) package manager installed you can do this with `npm i -g pnpm`) and then `pnpm dev` to spin up the dev server.

## Performance

[PageSpeed Insights](https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fwww.engaging.engineering), 3 December 2026, Lighthouse 13.6.0:

| Page                                               | Performance | Accessibility | Best Practices | SEO |
| -------------------------------------------------- | ----------- | ------------- | -------------- | --- |
| [Home](https://www.engaging.engineering/) - mobile | 100         | 100           | 100            | 100 |
| Home - desktop                                     | 100         | 100           | 100            | 100 |
| [CV](https://www.engaging.engineering/cv) - mobile | 100         | 100           | 100            | 100 |
| CV - desktop                                       | 100         | 100           | 100            | 100 |

Mobile is the number worth quoting: it is an emulated Moto G Power on throttled
4G, the harder of the two tests. Largest Contentful Paint is still the only
metric not at full marks there - 1.5s on Home, 1.7s on the CV - with everything
else passing comfortably (CLS 0 on both, Total Blocking Time around 40ms on
Home and 30ms on the CV).

Home mobile's performance score and LCP are confirmed changes this round, now
100 and 1.5s, while CV mobile's move to a 100 performance score and the Total
Blocking Time swings on both pages moved no further than their own runs
varied, so none of those are claimed as changes.

Each figure is the median of three runs, taken after one discarded warm-up run
per page. A single run moves by a point or two either way, which is wide enough
to invent an improvement that is not there - and the warm-up matters more than
that: the LCP element is an image served through `/_next/image`, which took
311ms against a cold edge cache and about 20ms against a warm one. Six
measurements of unchanged code once ranged from 90 to 100 on that alone.

The warm-up narrowed that but did not close it. Two sittings 27 minutes apart
on the same commit later read 99 and 91 on Home mobile, with LCPs of 2.0s and
3.3s. The cause turned out to be PageSpeed's test machines rather than the page.
In some runs the browser drew nothing for one to two seconds after the page had
finished parsing: one CV run had parsed by 379ms and hydrated by 749ms, with an
idle main thread, and nothing reached the screen until 1453ms. Lighthouse
simulates mobile LCP from everything that happened before the observed paint,
so a held frame of a second can cost five or six points. How often it happens
varies through the day, from 1 mobile run in 12 to 7 in 12, and it has never
happened in a local run.

So the site is now measured twice with a gap, and each figure records both
sittings and the range across every run. A run where nothing was drawn for over
500ms after parsing is measured again, up to five times, and every discarded
attempt stays in the report. Across the 48 runs recorded with paint timings,
clean runs painted within 202ms of parsing and held ones at least 993ms after,
so the test sits well clear of both, and it ignores the score. If the two
sittings still disagree, the routine publishes nothing. It is described under
[Maintenance](#maintenance).

The mobile numbers moved from 93 and 94, measured the same way immediately
before the change, when the stylesheet stopped being a second request:
`experimental.inlineCss` puts it in the document, so the critical path is one
deep rather than two, and LCP came down by half a second on Home and nearly a
second on the CV.

These are lab numbers. Field data needs enough real traffic for the Chrome UX
Report to have a sample, and this domain does not have it, so there is nothing
to publish there yet.

Run it yourself with the link above rather than taking these on trust. A mobile
run that hits a held frame will come in a few points lower, so run it again if
it does. Chrome's own Lighthouse tab will disagree too, mostly because it runs
on your machine and inside your extensions.

## Maintenance

Two AI routines run monthly in GitHub Actions, and both open a pull request
rather than changing anything themselves. Each splits the work the same way: a script
does what can be decided - measuring, taking a median, reading version numbers -
and Claude does the part that needs judgement, then explains it in the PR.

**PageSpeed** (`.github/workflows/pageSpeed.yml`, the 1st of each month) measures
both pages on both strategies as described above, and compares the result with
the table here, under the rules in `.github/prompts/pageSpeed.md`. There are
three outcomes, and two of them change nothing:

- **Held** - the two sittings agree, and nothing moved by more than a point or
  0.2s of LCP. The usual month.
- **Unconfirmed** - either the two sittings disagree with each other, or a
  figure moved by no more than its individual runs wandered. The run says which
  of the two in its summary, and publishes nothing: a figure the measurement
  cannot support is not a figure.
- **Moved** - the sittings agree, and the figure moved further than the runs
  wandered. The run updates the table and the sentence under it and opens a PR,
  quoting both sittings behind every number it claims moved.

It cannot touch application code. Every run keeps its raw measurement as a
build artifact for 90 days, and a run can be asked to produce one without
judging it or opening anything:

```bash
gh workflow run pageSpeed.yml -f measureOnly=true
```

That is how a figure that looks like measurement noise gets checked rather than
argued about, and it is where both rules above came from. An earlier run
published a desktop score of 69 while saying in its own PR body that it did not
believe it; a re-measure read 100, with Total Blocking Time at 0ms against the
1023ms behind the 69. The fix after that compared a move against the spread
within a single sitting, and the very next sitting disagreed with its
predecessor by eight points while being internally consistent to within one.
Hence two sittings: the only disagreement worth trusting is between
measurements taken far enough apart to be separate questions.

**A fallen score** goes further. A script lists any score more than two points
below the table in every run of both sittings, which is further than a single
run varies, and that list starts `.github/workflows/pageSpeedRegression.yml`.
The agent there reproduces the failing audit on the live site and against a
local production build, finds the cause, and opens a PR to fix it - or explains
why there is nothing in the repo to fix. It may change application code, but
not silence the symptom, and not touch the table, the measurement or its own
rules. December's fall, a regenerated home page rendered at `/index`, is the
case it was built from.

**Dependencies** (`.github/workflows/dependencies.yml`, the 2nd) raises every
patch and minor version, runs `pnpm verify`, and opens a PR if it passes. If it
fails, Claude finds the package that broke it, drops that one, and ships the
rest with the error that caused it - the first month's run would have dropped
jsdom 30.1.0 for exactly this. It may only edit `package.json` and the lockfile, and a check after it enforces
that: a branch that changes anything else is closed and the run fails.

Majors are never applied by that routine. The monthly PR lists them and how
long each has been held back, and `.github/workflows/dependencyMajor.yml` takes
one on when asked by name:

```bash
gh workflow run dependencyMajor.yml -f packages="vitest,@vitest/coverage-istanbul"
```

That one may change code, because a major usually needs it - under a rule
against weakening any check to reach green. If the only way through is a lower
threshold or a skipped test, it opens no PR and explains why instead.

The line between the two is the point: unattended, an agent may only raise
versions and drop what breaks, so a bad call is a PR nobody merges. Anything
that edits code to satisfy a dependency is something asked for by name, and
reviewed.

Both routines keep their rules in `.github/prompts/`, read by the workflow and
by an eval suite under `evals/` that scores the same judgement against recorded
inputs - a measurement that disagreed with itself, a plan whose bumps break the
coverage floor. `pnpm eval` runs it, `.github/workflows/evals.yml` runs it in
CI, and `pnpm verify` fails if a rule changes without the suite's prompts being
rebuilt from it. The suites do not gate a commit: they cost money and they are
not deterministic, which is the same reason the routines themselves open PRs
instead of merging.

Versions are pinned exactly, and `.npmrc` sets `save-exact` so `pnpm add` keeps
it that way. A version only moves when one of these routines, or a person,
decides it should.

## Working with agents

Billy built this site by hand. AI came in recently, through Claude Code. It
runs the monthly routines under [Maintenance](#maintenance): updating
dependencies, measuring PageSpeed, and sending a fallen score to an agent that
finds and fixes the cause. Each opens a pull request he reviews, and eval suites
score their judgement. Beyond those, it has helped with some of the newer work
across the three repos, in sessions he steers and reviews. The setup around it is built on one idea: an
agent's report that something works is not evidence that it does, so
something other than the agent checks.

**Hooks.** Two run in every session, in all three repos:

- After every edit, the file just touched is lint-fixed and formatted. An error
  the linter cannot fix goes straight back to the agent, rather than surfacing
  minutes later as a failed build.
- Before the agent may finish, the repo's full verify runs - lint, format,
  types, every test at 100% coverage, and the build - if anything changed since
  the last green run. A failure sends the agent back to fix it once; a second
  failure is shown to the person instead of looping. The worker's version
  mirrors its CI job step for step, apart from the vulnerability check, which
  fetches a fresh database each run and reports nothing a code change could
  fix.

**Skills.** Three, shared by the repos:

- `commit` writes messages in the house style: a subject that states what is
  now true, and a prose body explaining the problem and the reasoning, because
  the squashed history is often the only record of why.
- `unit-test` writes tests that read like their neighbours - a `setup` helper,
  queries by role, an axe check on components - and reaches 100% coverage
  without ignore comments.
- `contract-change` plans a change to the shapes no type checker spans: the
  stream payload, the content hash both languages must agree on byte for byte,
  and the HTTP endpoints between the three repos. It makes the consumer deploy
  first.

A skill is only worth keeping if it changes the output, so each has an eval
that runs the same task with and without it, three times each. The commit
message scored 1.00 with the skill and 0.71 without; the component test scored
1.00 with it and between 0 and 0.29 without.

**Instructions.** Each repo has a `CLAUDE.md` with its commands and the rules
that are not obvious from the code, and one above the three holds the table of
contracts between them, with the order to deploy a change to one. They are kept
out of the public repos.

**Permissions.** Sessions are connected to the running system - Vercel, Fly,
Upstash and GitHub - so a failed render can be traced through deploy, queue and
worker logs without anyone pasting them in. Reading is allowed. Anything that
changes infrastructure is denied or asks first, and merging, deploying,
triggering workflows and touching secrets are denied outright: an agent can
investigate production but not change it.

**Evals.** Wherever an agent makes a judgement unattended, that judgement is
scored against recorded cases, many of them real past failures:

- the PageSpeed and dependency routines, and the agent that investigates a
  fallen PageSpeed score, under `evals/` here (see [Maintenance](#maintenance));
- the skills above;
- the retrieval behind the site's "Ask about my work" box, in
  [engaging-service](https://github.com/bcwatson22/engaging-service).

The pattern across all of it is the same one the dependency guard taught. The
dependency routine is told it may only edit `package.json` and the lockfile,
but what holds it to that is a step after it: a branch that changes any other
file, or the scripts in `package.json`, is closed and the run fails. A rule in a
prompt is a request, and a check after the agent is the rule.

## Stack

### Next

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/nextdotjs/000000/FFFFFF" alt="Next icon" width="32" />
    </td>
    <td>
      It uses Next's app router, making use of modern features like Suspense streaming, server components, view transitions between pages, a generated Open Graph image, and manifest, robots and sitemap written as code.
    </td>
  </tr>
</table>

### GraphQL

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/graphql/E10098/E10098" alt="GraphQL icon" width="32" />
    </td>
    <td>
      GraphQL is used to query and fetch data from Hygraph's headless endpoint. A small typed <code>fetch</code> client does the talking, and caching is handled by Next's <code>unstable_cache</code> with a tag the CMS webhook revalidates - so a publish refreshes the site within seconds without a rebuild.
    </td>
  </tr>
</table>

### Node

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/nodedotjs/5FA04E/5FA04E" alt="Node icon" width="32" />
    </td>
    <td>
      A custom Node script saves local snapshots of the GraphQL query responses, so a CMS outage degrades to the last known-good content rather than an error page. The snapshot is refreshed on every build.
    </td>
  </tr>
</table>

### Vitest

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/vitest/068C46/00FF74" alt="Vitest icon" width="32" />
    </td>
    <td>
      100% code coverage, with a blazing fast test runner that also offers enhanced DX and watch mode compared to Jest. The threshold is set in <code>vitest.config.mjs</code> and enforced by CI, so the number on the badge above cannot quietly rot.
    </td>
  </tr>
</table>

### TypeScript

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/typescript/3178C6/3178C6" alt="TypeScript icon" width="32" />
    </td>
    <td>
      Of course, everything is strongly typed! To do otherwise in this day and age should be unthinkable.
    </td>
  </tr>
</table>

### Render service

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/googlechrome/4285F4/4285F4" alt="Chrome icon" width="32" />
    </td>
    <td>
      The downloadable CV PDF and the PWA splash screens are rendered by driving headless Chrome over the live site. That used to run inside <code>next build</code>, so every deploy downloaded a browser and paid for a full render. Now the same CMS publish that revalidates the site also reaches <a href="https://github.com/bcwatson22/engaging-service">engaging-service</a>, which queues the job on a Redis stream for <a href="https://github.com/bcwatson22/engaging-worker">engaging-worker</a> to render in Go. A production deploy of this site asks the same service to check the artifacts against the pages it just shipped, so a code change reaches the PDF too, not only a content change. The artifacts are stored in R2 and proxied back through this domain.
    </td>
  </tr>
</table>

### oxlint & oxfmt

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/oxc/008C89/00F7F1" alt="Oxc icon" width="32" />
    </td>
    <td>
      Linting and formatting are handled by <a href="https://oxc.rs/">oxlint and oxfmt</a> - the Rust-based toolchain that replaced ESLint and Prettier here. The type-aware pass runs as its own CI step, since it is the slow one. Worth noting the tooling is compiled Rust even though every line in this repo is TypeScript.
    </td>
  </tr>
</table>

### Tailwind

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/tailwindcss/06B6D4/06B6D4" alt="Tailwind icon" width="32" />
    </td>
    <td>
      Flexibility and speed of development made styling with Tailwind a no-brainer. The clock animation on the Home page was particularly fun to build!
    </td>
  </tr>
</table>

### Motion

<table>
  <tr>
    <td width="58">
      <img src=".github/icons/motion.svg" alt="Motion icon" width="32" />
    </td>
    <td>
      Subtle motion and interactions bring the CV page to life, both via scroll-anchored line animations and scroll-triggered section transitions.
    </td>
  </tr>
</table>

### Hygraph

<table>
  <tr>
    <td width="58">
      <img src=".github/icons/hygraph.png" alt="Hygraph icon" width="32" />
    </td>
    <td>
      Hygraph was chosen as the Headless CMS. Their approach to content modelling, custom components and field validation makes for a really pleasing UX.
    </td>
  </tr>
</table>

### Vercel

<table>
  <tr>
    <td width="58">
      <img src="https://cdn.simpleicons.org/vercel/000000/FFFFFF" alt="Vercel icon" width="32" />
    </td>
    <td>
      Using Vercel to deploy and host any Next project is a dream. Deploys are for code changes only - content reaches the site through the Hygraph publish webhook, which revalidates the cache rather than triggering a build.
    </td>
  </tr>
</table>
