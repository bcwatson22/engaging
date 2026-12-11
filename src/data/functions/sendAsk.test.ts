import {
  type AskEvent,
  endpoint,
  eventOf,
  readEvents,
  sendAsk,
} from './sendAsk';

type Options = {
  status?: number;
  chunks?: string[];
  rejects?: boolean;
  hasBody?: boolean;
};

const question = 'What did Billy do at Pets at Home?';

const streamOf = (chunks: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();

  return new ReadableStream({
    start: (controller) => {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
};

const failingStream = (chunks: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  let sent = 0;

  return new ReadableStream({
    pull: (controller) => {
      if (sent < chunks.length) {
        controller.enqueue(encoder.encode(chunks[sent]));
        sent += 1;
      } else controller.error(new Error('connection reset'));
    },
  });
};

const collect = async (
  events: AsyncGenerator<AskEvent>,
): Promise<AskEvent[]> => {
  const seen: AskEvent[] = [];

  for await (const event of events) seen.push(event);

  return seen;
};

const done = 'event: done\ndata: {}\n\n';

/* Sent after the stream has stopped, so a reader that stops in time never
   sees it. */
const neverRead = 'event: delta\ndata: {"text":"never read"}\n\n';

const answer = [
  'event: delta\ndata: {"text":"He led "}\n\n',
  'event: delta\ndata: {"text":"15 engineers."}\n\n',
  'event: citation\ndata: {"title":"CV","url":"https://www.engaging.engineering/cv"}\n\n',
  done,
];

/* The first of those, as read. */
const started = { type: 'delta', text: 'He led ' } as const;

const setup = ({
  status = 200,
  chunks = answer,
  rejects = false,
  hasBody = true,
}: Options = {}) => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(() =>
    rejects
      ? Promise.reject(new Error('network'))
      : Promise.resolve({
          ok: status >= 200 && status < 300,
          status,
          body: hasBody ? streamOf(chunks) : null,
        } as Response),
  );

  vi.stubGlobal('fetch', fetch);

  return { fetch, controller: new AbortController() };
};

describe('sendAsk', () => {
  beforeEach(() => vi.clearAllMocks());

  afterEach(() => vi.unstubAllGlobals());

  it('posts the question to the ask endpoint', async () => {
    const { fetch, controller } = setup();

    await sendAsk(question, controller.signal);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      endpoint,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ question }),
      }),
    );
  });

  it('passes the caller’s signal through, so asking again can abort', async () => {
    const { fetch, controller } = setup();

    await sendAsk(question, controller.signal);

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      endpoint,
      expect.objectContaining({ signal: controller.signal }),
    );
  });

  it('streams the answer’s events in order', async () => {
    const { controller } = setup();

    const result = await sendAsk(question, controller.signal);

    expect(result.outcome).toBe('streaming');
    expect(
      result.outcome === 'streaming' && (await collect(result.events)),
    ).toEqual([
      started,
      { type: 'delta', text: '15 engineers.' },
      {
        type: 'citation',
        title: 'CV',
        url: 'https://www.engaging.engineering/cv',
      },
      { type: 'done' },
    ]);
  });

  it.each([
    { status: 400, outcome: 'invalid' },
    { status: 429, outcome: 'limited' },
    { status: 503, outcome: 'disabled' },
    { status: 502, outcome: 'failed' },
    { status: 500, outcome: 'failed' },
  ])(
    'reads a $status before the stream as $outcome',
    async ({ status, outcome }) => {
      const { controller } = setup({ status });

      expect(await sendAsk(question, controller.signal)).toEqual({ outcome });
    },
  );

  it('fails when an answer arrives with no body to read', async () => {
    const { controller } = setup({ hasBody: false });

    expect(await sendAsk(question, controller.signal)).toEqual({
      outcome: 'failed',
    });
  });

  it('fails when the service cannot be reached', async () => {
    const { controller } = setup({ rejects: true });

    expect(await sendAsk(question, controller.signal)).toEqual({
      outcome: 'failed',
    });
  });
});

describe('readEvents', () => {
  const read = (
    chunks: string[],
    signal = new AbortController().signal,
  ): Promise<AskEvent[]> => collect(readEvents(streamOf(chunks), signal));

  /* The network decides where a read ends, not the service. */
  it('joins an event split across reads', async () => {
    expect(
      await read([
        'event: del',
        'ta\ndata: {"te',
        'xt":"Hi"}\n',
        '\nevent: done\ndata: {}\n\n',
      ]),
    ).toEqual([{ type: 'delta', text: 'Hi' }, { type: 'done' }]);
  });

  it('reads several events from one read', async () => {
    expect(await read([answer.join('')])).toHaveLength(4);
  });

  it('skips the service’s keep-alive comments', async () => {
    expect(await read([': keep-alive\n\n', done])).toEqual([{ type: 'done' }]);
  });

  it('accepts lines ended with a carriage return as well', async () => {
    expect(await read(['event: done\r\ndata: {}\r\n\r\n'])).toEqual([
      { type: 'done' },
    ]);
  });

  it('passes a reset through, so the text so far can be discarded', async () => {
    expect(await read(['event: reset\ndata: {}\n\n', done])).toEqual([
      { type: 'reset' },
      { type: 'done' },
    ]);
  });

  it('stops at an error from the service', async () => {
    expect(
      await read(['event: error\ndata: {"reason":"failed"}\n\n', neverRead]),
    ).toEqual([{ type: 'error', reason: 'failed' }]);
  });

  it('stops reading at done', async () => {
    expect(await read([done, neverRead])).toEqual([{ type: 'done' }]);
  });

  it('reports a stream that ends without finishing as an error', async () => {
    expect(await read([answer[0]])).toEqual([started, { type: 'error' }]);
  });

  it('reports a dropped connection as an error', async () => {
    expect(
      await collect(
        readEvents(failingStream([answer[0]]), new AbortController().signal),
      ),
    ).toEqual([started, { type: 'error' }]);
  });

  /* Closing the box or asking again aborts on purpose: nobody is waiting. */
  it('ends quietly when the caller aborted', async () => {
    const controller = new AbortController();

    controller.abort();

    expect(
      await collect(readEvents(failingStream([answer[0]]), controller.signal)),
    ).toEqual([started]);
  });
});

describe('eventOf', () => {
  it('ignores an event this client does not know', () => {
    expect(eventOf('event: thinking\ndata: {}')).toBeUndefined();
  });

  it('ignores an event whose data is not JSON', () => {
    expect(eventOf('event: delta\ndata: {not json')).toBeUndefined();
  });

  it('reads an event with no data as an empty one', () => {
    expect(eventOf('event: done')).toEqual({ type: 'done' });
  });
});
