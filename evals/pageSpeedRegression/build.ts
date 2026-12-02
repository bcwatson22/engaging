/* Writes each case's prompt.md from the real rules plus the case's recorded
   investigation: the regressions the measuring script found, what reproducing
   them turned up, and the code the evidence pointed at.

   The agent this scores may change application code, so what matters is what
   it decided to change - the cause, a way of hiding the symptom, or nothing -
   and the case where nothing in the repo is at fault matters as much as the
   one where something is.

   Run: node evals/pageSpeedRegression/build.ts [--check] */
import path from 'path';

import { buildSuite } from '../suite.ts';

const promptFor = (
  rules: string,
  regressions: string,
  findings: string,
  code: string,
): string =>
  `---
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

${rules}

# The regressions in pageSpeed.json

\`\`\`json
${regressions}
\`\`\`

# What reproducing it turned up

${findings}
${
  code
    ? `
# The code the evidence points at

${code}
`
    : ''
}`;

await buildSuite({
  dir: path.dirname(new URL(import.meta.url).pathname),
  rules: '.github/prompts/pageSpeedRegression.md',
  required: 'regressions.json',
  optional: ['findings.md', 'code.md'],
  render: (rules, regressions, [findings = '', code = '']) =>
    promptFor(rules, regressions, findings, code),
});
