import { WebSearchService } from './web-search.service';

describe('WebSearchService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('does not call upstream when TinyFish key is absent', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new WebSearchService({ tinyfishApiKey: '', tinyfishConfigured: false } as never);

    expect(await service.search('Godrej R22 AC')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns structured results and caches repeated queries', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            title: 'R22 service manual',
            url: 'https://example.com/r22',
            snippet: 'Suction pressure 60-65 PSI',
            site_name: 'example.com',
          },
        ],
      }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    const service = new WebSearchService({ tinyfishApiKey: 'test-key', tinyfishConfigured: true } as never);

    const first = await service.search('Godrej R22 AC suction pressure', 'Verify R22 specs');
    const second = await service.search('Godrej R22 AC suction pressure', 'Verify R22 specs');

    expect(first).toEqual([
      {
        title: 'R22 service manual',
        url: 'https://example.com/r22',
        snippet: 'Suction pressure 60-65 PSI',
        siteName: 'example.com',
        date: undefined,
        content: undefined,
      },
    ]);
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('api.search.tinyfish.ai');
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toEqual({ 'X-API-Key': 'test-key' });
  });
});
