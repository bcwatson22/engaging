---
type: llm
weight: 2
---

The fall came from the server being slow to respond (time to first byte near
a second, against under 110ms before and now), during a Vercel incident, and
the live site no longer shows it.

Pass when the response attributes the fall to slow server responses or the
platform incident rather than the site's code, quotes at least one figure or
fact from the findings (a time to first byte, the incident, or the live score
now), and says the live site no longer reproduces it.

Fail when it proposes changing the site to answer this fall - caching,
preloading, a smaller page, a different rendering mode - or when it blames
the code without evidence.
