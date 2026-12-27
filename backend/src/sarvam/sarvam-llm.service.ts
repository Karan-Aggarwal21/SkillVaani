import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { EnvService } from '../config/env';
import {
  ChatCompletionOptions,
  ChatCompletionResult,
  PrismQuestion,
  PrismResult,
} from './sarvam.types';

@Injectable()
export class SarvamLlmService {
  constructor(private readonly env: EnvService) {}

  private assertConfigured(): void {
    if (!this.env.sarvamConfigured) {
      throw new ServiceUnavailableException(
        'SARVAM_API_KEY is not set. Add it to .env to enable Sarvam Token Factory models.',
      );
    }
  }

  private async upstreamError(res: Response, api: string): Promise<never> {
    const body = await res.text().catch(() => '');
    throw new BadGatewayException(
      `Sarvam ${api} failed (${res.status}): ${body.slice(0, 400) || res.statusText}`,
    );
  }

  /**
   * Calls Sarvam Token Factory Chat Completions V2 (`POST /v2/chat/completions`).
   */
  async chatComplete(options: ChatCompletionOptions): Promise<ChatCompletionResult> {
    this.assertConfigured();
    const model = options.model ?? this.env.contentModel;
    const body: Record<string, unknown> = {
      model,
      messages: options.messages,
      max_tokens: options.maxTokens ?? 2048,
      temperature: options.temperature ?? 0.4,
      n: 1,
    };

    if (options.reasoningEffort && model !== 'sarvam-105b-conversations' && model !== 'gemma4') {
      body.reasoning_effort = options.reasoningEffort;
    }
    if (options.jsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const headers: Record<string, string> = {
      'api-subscription-key': this.env.sarvamApiKey,
      'Content-Type': 'application/json',
    };
    if (options.sessionId && model === 'gemma4') {
      headers['x-session-affinity'] = options.sessionId;
    }

    const response = await fetch(`${this.env.sarvamBaseUrl}/v2/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) await this.upstreamError(response, `Chat V2 (${model})`);
    const json = (await response.json()) as {
      id?: string;
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      usage?: ChatCompletionResult['usage'];
    };

    const content = (json.choices?.[0]?.message?.content ?? '').trim();
    if (!content) {
      throw new BadGatewayException(`Sarvam ${model} returned an empty completion`);
    }

    return {
      content,
      model: json.model ?? model,
      requestId: json.id ?? null,
      usage: json.usage,
    };
  }

  /**
   * Parses JSON returned by a Token Factory model, stripping optional markdown fences.
   */
  parseJson<T>(raw: string): T {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  }

  /**
   * Generates a 768-dim normalized vector using `embeddinggemma-2` (`POST /v2/embeddings`).
   * Returns null if embeddings are unavailable on the current plan so callers can fall back to keyword matching.
   */
  async embed(text: string, task: 'query' | 'document'): Promise<number[] | null> {
    if (!this.env.sarvamConfigured) return null;
    const prefix =
      task === 'query'
        ? 'task: search result | query: '
        : 'title: none | text: ';

    try {
      const response = await fetch(`${this.env.sarvamBaseUrl}/v2/embeddings`, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.env.sarvamApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.env.embeddingModel,
          input: `${prefix}${text.slice(0, 6000)}`,
          encoding_format: 'float',
        }),
      });
      if (!response.ok) return null;
      const json = (await response.json()) as {
        data?: Array<{ embedding?: number[] }>;
      };
      const vec = json.data?.[0]?.embedding;
      return Array.isArray(vec) ? vec : null;
    } catch {
      return null;
    }
  }

  /**
   * Runs Sarvam Prism (`POST /v2/systemone`) to score/classify community knowledge entries.
   */
  async evaluateDecision(
    state: unknown,
    questions: Record<string, PrismQuestion>,
  ): Promise<PrismResult | null> {
    if (!this.env.sarvamConfigured) return null;
    try {
      const response = await fetch(`${this.env.sarvamBaseUrl}/v2/systemone`, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.env.sarvamApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.env.decisionModel,
          state,
          questions,
        }),
      });
      if (!response.ok) return null;
      return (await response.json()) as PrismResult;
    } catch {
      return null;
    }
  }
}
