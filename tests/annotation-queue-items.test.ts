import { Langsmith } from '../src/client';

const page = (id: string, previousCursor: string | null) =>
  new Response(
    JSON.stringify({ items: [{ id, item_type: 'RUN' }], next_cursor: null, previous_cursor: previousCursor }),
    { headers: { 'content-type': 'application/json' } },
  );

describe('annotation queue items', () => {
  test('previous_cursor walks back from the end', async () => {
    const fetch = jest.fn(async (url: string | URL | Request) =>
      new URL(String(url)).searchParams.has('cursor') ?
        page('item-2', null)
      : page('item-3', 'before-item-3'),
    );
    const client = new Langsmith({ apiKey: 'test', baseURL: 'https://example.test', fetch });
    const params = { status: 'needs_my_review', direction: 'backward', page_size: 1 } as const;

    const last = await client.annotationQueues.items.list('queue-1', params);
    const earlier = await client.annotationQueues.items.list('queue-1', {
      ...params,
      cursor: last.previous_cursor,
    });

    expect(last.items.map((item) => item.id)).toEqual(['item-3']);
    expect(last.previous_cursor).toBe('before-item-3');
    expect(earlier.items.map((item) => item.id)).toEqual(['item-2']);
    expect(earlier.previous_cursor).toBe('');

    const urls = fetch.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls.map((url) => url.pathname)).toEqual([
      '/api/v1/platform/annotation-queues/queue-1/items',
      '/api/v1/platform/annotation-queues/queue-1/items',
    ]);
    expect(urls.map((url) => Object.fromEntries(url.searchParams))).toEqual([
      { status: 'needs_my_review', direction: 'backward', page_size: '1' },
      { status: 'needs_my_review', direction: 'backward', page_size: '1', cursor: 'before-item-3' },
    ]);
  });
});
