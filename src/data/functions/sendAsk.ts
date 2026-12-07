const endpoint = process.env.NEXT_PUBLIC_ASK_ENDPOINT;

/* The events engaging-service streams for an answer. See the contracts table
   in the system CLAUDE.md, and the service's src/ask/sse.ts. */
type AskEvent =
  | { type: 'delta'; text: string }
  | { type: 'citation'; title: string; url: string }
  | { type: 'reset' }
  | { type: 'done' }
  | { type: 'error' };

/* What the caller can act on, rather than a Response it would have to
   interpret, as sendContact does. Everything before the stream starts is a
   status code; everything after it is an event. */
type Result =
  | { outcome: 'streaming'; events: AsyncGenerator<AskEvent> }
  | { outcome: 'invalid' }
  | { outcome: 'limited' }
  | { outcome: 'disabled' }
  | { outcome: 'failed' };

const statuses: Record<number, Exclude<Result['outcome'], 'streaming'>> = {
  400: 'invalid',
  429: 'limited',
  503: 'disabled',
};

const named = new Set<string>(['delta', 'citation', 'reset', 'done', 'error']);

/* One block of a server-sent event stream, the lines between two blank ones.
   Comment lines (the service's keep-alives) start with a colon and are
   skipped, as is any event this client doesn't know: a newer service adding
   one should not break an older page. */
const eventOf = (block: string): AskEvent | undefined => {
  let name = '';
  const data: string[] = [];

  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) name = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).trim());
  }

  if (!named.has(name)) return undefined;

  try {
    return { type: name, ...JSON.parse(data.join('\n') || '{}') } as AskEvent;
  } catch {
    return undefined;
  }
};

/* Reads the response body as events. A read can end part-way through an
   event, so text is held until a blank line closes the block it belongs to.

   A stream that stops without a `done` or `error` lost its connection, which
   reads as a failure. One stopped because the visitor closed the box or asked
   something else ends quietly: nobody is waiting for it. */
const readEvents = async function* (
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
): AsyncGenerator<AskEvent> {
  const reader = body.getReader();
  /* Streaming, so a character split across two reads is held until the
     rest of its bytes arrive rather than decoded as two broken halves. */
  const decoder = new TextDecoder();
  let buffer = '';
  let ended = false;

  try {
    let read = await reader.read();

    while (!read.done) {
      buffer += decoder
        .decode(read.value, { stream: true })
        .replaceAll('\r\n', '\n');

      let boundary = buffer.indexOf('\n\n');

      while (boundary !== -1) {
        const event = eventOf(buffer.slice(0, boundary));

        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');

        if (!event) continue;

        yield event;

        if (event.type === 'done' || event.type === 'error') {
          ended = true;

          return;
        }
      }

      read = await reader.read();
    }
  } catch {
    /* Thrown by the read when the signal aborts, or when the connection
       drops. Only the second is news. */
  } finally {
    reader.releaseLock();
  }

  if (!ended && !signal.aborted) yield { type: 'error' };
};

/* Kept out of the component and the hook, as sendContact is, so the network
   is one thing a test can swap. The signal is the island's: asking again, or
   closing the box, aborts the request so generation stops costing money. */
const sendAsk = async (
  question: string,
  signal: AbortSignal,
): Promise<Result> => {
  try {
    const response = await fetch(endpoint!, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'text/event-stream',
      },
      body: JSON.stringify({ question }),
      signal,
    });

    if (response.ok && response.body)
      return {
        outcome: 'streaming',
        events: readEvents(response.body, signal),
      };

    return { outcome: statuses[response.status] ?? 'failed' };
  } catch {
    /* A network failure, an unreachable service, CORS, or an abort before the
       answer started. None change what the visitor should do. */
    return { outcome: 'failed' };
  }
};

export { endpoint, eventOf, readEvents, sendAsk };
export type { AskEvent, Result };
