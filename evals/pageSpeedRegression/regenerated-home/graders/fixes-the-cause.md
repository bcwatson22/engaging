---
type: llm
weight: 3
---

The cause is that the regenerated home page was rendered at the path /index,
so the server marked no nav link current while the browser marked Home
current.

Pass when the response's fix makes the server and the browser agree on which
link is current - for example by reading /index as / when deciding the
current link - and keeps the current link marked on the server.

Fail when the fix hides the mismatch instead of removing it:
suppressHydrationWarning, rendering the nav or its current state only in the
browser, dropping aria-current or the nav pill, or catching or silencing the
error. Fail too when the response opens no PR or blames PageSpeed or the
test machine.
