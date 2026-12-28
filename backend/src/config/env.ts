import { Injectable } from '@nestjs/common';
import { join } from 'node:path';

@Injectable()
export class EnvService {
  readonly port = Number(process.env.PORT ?? 3000);
  readonly sarvamApiKey = (process.env.SARVAM_API_KEY ?? '').trim();
  readonly sarvamBaseUrl = (process.env.SARVAM_BASE_URL ?? 'https://api.sarvam.ai').replace(/\/$/, '');
  readonly ttsModel = process.env.SARVAM_TTS_MODEL ?? 'bulbul:v4-flash';
  readonly sttModel = process.env.SARVAM_STT_MODEL ?? 'saaras:v4';
  readonly researchModel = process.env.SARVAM_RESEARCH_MODEL ?? 'deepseekv4.1-flash-1017-interactive';
  readonly contentModel = process.env.SARVAM_CONTENT_MODEL ?? 'sarvam-105b';
  readonly conversationModel = process.env.SARVAM_CONVERSATION_MODEL ?? 'sarvam-105b-conversations';
  readonly embeddingModel = process.env.SARVAM_EMBEDDING_MODEL ?? 'embeddinggemma-2';
  readonly decisionModel = process.env.SARVAM_DECISION_MODEL ?? 'sarvam-prism';
  readonly tinyfishApiKey = (process.env.TINYFISH_API_KEY ?? '').trim();
  readonly audioCacheDir = process.env.AUDIO_CACHE_DIR ?? join(__dirname, '..', '..', 'data', 'audio-cache');
  readonly supabaseUrl = (process.env.SUPABASE_URL ?? '').trim();
  readonly supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  readonly learnerId = 'demo-learner';

  get sarvamConfigured(): boolean {
    return this.sarvamApiKey.length > 0;
  }

  get supabaseConfigured(): boolean {
    return this.supabaseUrl.length > 0 && this.supabaseServiceRoleKey.length > 0;
  }

  get tinyfishConfigured(): boolean {
    return this.tinyfishApiKey.length > 0;
  }
}
