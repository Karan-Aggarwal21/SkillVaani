import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { EnvService } from '../config/env';
import { CoursesService } from '../courses/courses.service';

export interface TtsRequest {
  text: string;
  languageCode: string;
  pace: number;
  speaker?: string;
  codec?: 'mp3' | 'wav' | 'aac' | 'opus';
  sampleRate?: number;
}

export interface TtsResult {
  audioBase64: string;
  mimeType: string;
  codec: string;
  requestId: string | null;
  cached: boolean;
}

export interface SttResult {
  transcript: string;
  languageCode: string;
  requestId: string | null;
}

const TTS_LIMIT = 2500;
const CACHE_MIMES: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  aac: 'audio/aac',
  opus: 'audio/opus',
};

@Injectable()
export class SarvamService {
  private readonly cacheDir: string;

  constructor(
    private readonly env: EnvService,
    private readonly courses: CoursesService,
  ) {
    this.cacheDir = resolve(process.cwd(), this.env.audioCacheDir);
    mkdirSync(this.cacheDir, { recursive: true });
  }

  private assertConfigured(): void {
    if (!this.env.sarvamConfigured) {
      throw new ServiceUnavailableException(
        'SARVAM_API_KEY is not set. Add it to .env to enable Sarvam TTS/STT.',
      );
    }
  }

  private normalizeRequest(req: TtsRequest): Required<Pick<TtsRequest, 'text' | 'languageCode' | 'pace' | 'speaker' | 'codec' | 'sampleRate'>> {
    const text = (req.text ?? '').trim();
    if (!text) throw new BadRequestException('text must not be empty');
    if (text.length > TTS_LIMIT) {
      throw new BadRequestException(`text exceeds Sarvam REST limit of ${TTS_LIMIT} characters`);
    }
    if (!this.courses.getLanguage(req.languageCode)) {
      throw new BadRequestException(`Unsupported language_code: ${req.languageCode}`);
    }
    if (req.pace < 0.5 || req.pace > 2.0) {
      throw new BadRequestException('pace must be between 0.5 and 2.0');
    }
    const codec = req.codec ?? 'mp3';
    if (!CACHE_MIMES[codec]) throw new BadRequestException(`Unsupported codec: ${codec}`);
    const sampleRate = req.sampleRate ?? 24000;
    if (![8000, 16000, 22050, 24000, 32000, 44100, 48000].includes(sampleRate)) {
      throw new BadRequestException('Unsupported speech_sample_rate');
    }
    const speaker = req.speaker ?? this.courses.getLanguage(req.languageCode)!.speaker;
    return { text, languageCode: req.languageCode, pace: req.pace, speaker, codec, sampleRate };
  }

  private cacheKey(normalized: ReturnType<SarvamService['normalizeRequest']>): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          model: this.env.ttsModel,
          ...normalized,
        }),
      )
      .digest('hex');
  }

  private async upstreamError(res: Response, api: string): Promise<never> {
    const body = await res.text().catch(() => '');
    throw new BadGatewayException(
      `Sarvam ${api} failed (${res.status}): ${body.slice(0, 400) || res.statusText}`,
    );
  }

  async synthesize(req: TtsRequest): Promise<TtsResult> {
    this.assertConfigured();
    const n = this.normalizeRequest(req);
    if (n.languageCode !== 'en-IN' && this.isMostlyLatin(n.text)) {
      n.text = await this.translate(n.text, n.languageCode, 'en-IN');
    }
    const key = this.cacheKey(n);
    const audioPath = join(this.cacheDir, `${key}.${n.codec}`);
    const metaPath = join(this.cacheDir, `${key}.json`);

    if (existsSync(audioPath) && existsSync(metaPath)) {
      const meta = JSON.parse(readFileSync(metaPath, 'utf8')) as { requestId: string | null };
      return {
        audioBase64: readFileSync(audioPath).toString('base64'),
        mimeType: CACHE_MIMES[n.codec],
        codec: n.codec,
        requestId: meta.requestId,
        cached: true,
      };
    }

    const response = await fetch(`${this.env.sarvamBaseUrl}/text-to-speech`, {
      method: 'POST',
      headers: {
        'api-subscription-key': this.env.sarvamApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: n.text,
        language_code: n.languageCode,
        model: this.env.ttsModel,
        speaker: n.speaker,
        pace: n.pace,
        output_audio_codec: n.codec,
        speech_sample_rate: n.sampleRate,
        enable_preprocessing: true,
      }),
    });

    if (!response.ok) await this.upstreamError(response, 'TTS');
    const json = (await response.json()) as { audios?: string[]; request_id?: string };
    const audioBase64 = json.audios?.[0];
    if (!audioBase64) throw new BadGatewayException('Sarvam TTS returned no audio');

    writeFileSync(audioPath, Buffer.from(audioBase64, 'base64'));
    writeFileSync(metaPath, JSON.stringify({ requestId: json.request_id ?? null }));

    return {
      audioBase64,
      mimeType: CACHE_MIMES[n.codec],
      codec: n.codec,
      requestId: json.request_id ?? null,
      cached: false,
    };
  }

  async stream(req: TtsRequest): Promise<{ stream: Readable; mimeType: string }> {
    this.assertConfigured();
    const n = this.normalizeRequest(req);
    // HTTP stream caps sample rate at 24000 Hz.
    const sampleRate = Math.min(n.sampleRate, 24000);
    const response = await fetch(`${this.env.sarvamBaseUrl}/text-to-speech/stream`, {
      method: 'POST',
      headers: {
        'api-subscription-key': this.env.sarvamApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: n.text,
        language_code: n.languageCode,
        model: this.env.ttsModel,
        speaker: n.speaker,
        pace: n.pace,
        output_audio_codec: n.codec,
        speech_sample_rate: sampleRate,
        enable_preprocessing: true,
      }),
    });

    if (!response.ok) await this.upstreamError(response, 'TTS stream');
    if (!response.body) throw new BadGatewayException('Sarvam TTS stream returned empty body');
    return {
      stream: Readable.fromWeb(response.body as never),
      mimeType: CACHE_MIMES[n.codec],
    };
  }

  async transcribe(
    file: Express.Multer.File,
    languageCode?: string,
    keyterms?: string[],
    mode: 'transcribe' | 'translate' | 'codemix' = 'transcribe',
  ): Promise<SttResult> {
    this.assertConfigured();
    if (!file?.buffer?.length) throw new BadRequestException('Audio file is required');
    if (languageCode && languageCode !== 'unknown' && !this.courses.getLanguage(languageCode)) {
      throw new BadRequestException(`Unsupported language_code: ${languageCode}`);
    }

    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], {
      type: file.mimetype || 'audio/webm',
    });
    form.append('file', blob, file.originalname || 'recording.webm');
    form.append('model', this.env.sttModel);
    form.append('language_code', languageCode || 'unknown');
    form.append('mode', mode);
    if (keyterms?.length) {
      form.append(
        'keyterms',
        JSON.stringify(keyterms.slice(0, 50).map((t) => t.slice(0, 64))),
      );
    }

    const response = await fetch(`${this.env.sarvamBaseUrl}/speech-to-text`, {
      method: 'POST',
      headers: { 'api-subscription-key': this.env.sarvamApiKey },
      body: form,
    });

    if (!response.ok) await this.upstreamError(response, 'STT');
    const json = (await response.json()) as {
      transcript?: string;
      language_code?: string;
      request_id?: string;
    };
    return {
      transcript: (json.transcript ?? '').trim(),
      languageCode: json.language_code ?? languageCode ?? 'unknown',
      requestId: json.request_id ?? null,
    };
  }

  private isMostlyLatin(text: string): boolean {
    const letters = text.replace(/[^a-zA-Z\u0900-\u0D7F]/g, '');
    if (!letters.length) return false;
    const latin = text.replace(/[^a-zA-Z]/g, '').length;
    return latin / letters.length > 0.75;
  }

  /**
   * Translates text to the target Indian language using Sarvam Mayura (`POST /translate`).
   * Falls back to original text if translation fails or target is English.
   */
  async translate(
    text: string,
    targetLanguageCode: string,
    sourceLanguageCode = 'auto',
  ): Promise<string> {
    const clean = (text ?? '').trim();
    if (!clean || targetLanguageCode === sourceLanguageCode) {
      return clean;
    }
    if (!this.env.sarvamConfigured) return clean;
    try {
      const response = await fetch(`${this.env.sarvamBaseUrl}/translate`, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.env.sarvamApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: clean.slice(0, 950),
          source_language_code: sourceLanguageCode,
          target_language_code: targetLanguageCode,
          model: 'mayura:v1',
          ...(targetLanguageCode === 'en-IN'
            ? { mode: 'formal' }
            : { mode: 'modern-colloquial', output_script: 'fully-native' }),
        }),
      });
      if (!response.ok) return clean;
      const json = (await response.json()) as { translated_text?: string };
      return (json.translated_text ?? '').trim() || clean;
    } catch {
      return clean;
    }
  }

  /**
   * Speech-to-Speech (STS): transcribes user audio with Saaras v4 and synthesizes
   * the spoken text (or translated/processed text) with Bulbul v4-flash.
   */
  async speechToSpeech(input: {
    file: Express.Multer.File;
    sourceLanguageCode?: string;
    targetLanguageCode: string;
    pace?: number;
    keyterms?: string[];
  }): Promise<{ transcript: string; detectedLanguage: string; tts: TtsResult }> {
    const stt = await this.transcribe(
      input.file,
      input.sourceLanguageCode,
      input.keyterms,
      'transcribe',
    );
    const tts = await this.synthesize({
      text: stt.transcript || 'Audio received.',
      languageCode: input.targetLanguageCode,
      pace: input.pace ?? 1,
      codec: 'mp3',
    });
    return {
      transcript: stt.transcript,
      detectedLanguage: stt.languageCode,
      tts,
    };
  }
}
