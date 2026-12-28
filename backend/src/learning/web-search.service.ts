import { Injectable, Logger } from '@nestjs/common';
import { EnvService } from '../config/env';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  siteName: string;
  date?: string;
  content?: string;
}

interface TinySearchResponse {
  results?: Array<{
    title?: string;
    url?: string;
    snippet?: string;
    site_name?: string;
    date?: string;
    fetch?: { properties?: { text?: string } };
  }>;
}

@Injectable()
export class WebSearchService {
  private readonly logger = new Logger(WebSearchService.name);
  private readonly cache = new Map<string, { expiresAt: number; results: WebSearchResult[] }>();

  constructor(private readonly env: EnvService) {}

  async search(query: string, purpose?: string, fetchContent = false): Promise<WebSearchResult[]> {
    if (!this.env.tinyfishConfigured || !query.trim()) return [];

    const params = new URLSearchParams({
      query: query.trim().slice(0, 2000),
      location: 'IN',
      language: 'en',
    });
    if (purpose) params.set('purpose', purpose.slice(0, 2000));
    if (fetchContent) params.set('fetch', '{}');

    const key = `${params.toString()}|${fetchContent}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.results;

    try {
      const response = await fetch(`https://api.search.tinyfish.ai?${params.toString()}`, {
        method: 'GET',
        headers: { 'X-API-Key': this.env.tinyfishApiKey },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        this.logger.warn(`TinyFish search failed (${response.status})`);
        return [];
      }
      const json = (await response.json()) as TinySearchResponse;
      const results: WebSearchResult[] = (json.results ?? [])
        .filter((r) => r.url && (r.snippet || r.fetch?.properties?.text))
        .map((r) => ({
          title: r.title ?? r.site_name ?? r.url ?? '',
          url: r.url ?? '',
          snippet: r.snippet ?? '',
          siteName: r.site_name ?? '',
          date: r.date,
          content: r.fetch?.properties?.text?.slice(0, 6000),
        }));
      this.cache.set(key, { expiresAt: Date.now() + 60 * 60 * 1000, results });
      return results;
    } catch (error) {
      this.logger.warn(`TinyFish search error: ${(error as Error).message}`);
      return [];
    }
  }
}
