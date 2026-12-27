import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { EnvService } from './config/env';

describe('SkillVaani API (integration)', () => {
  let baseUrl: string;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EnvService)
      .useValue({
        port: 0,
        sarvamApiKey: '',
        sarvamBaseUrl: 'https://api.sarvam.ai',
        ttsModel: 'bulbul:v4-flash',
        sttModel: 'saaras:v4',
        researchModel: 'deepseekv4.1-flash-1017-interactive',
        contentModel: 'sarvam-105b',
        conversationModel: 'sarvam-105b-conversations',
        embeddingModel: 'embeddinggemma-2',
        decisionModel: 'sarvam-prism',
        audioCacheDir: 'data/audio-cache',
        supabaseUrl: '',
        supabaseServiceRoleKey: '',
        learnerId: 'demo-learner',
        sarvamConfigured: false,
        supabaseConfigured: false,
      })
      .compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.listen(0);
    const address = app.getHttpServer().address();
    baseUrl = `http://127.0.0.1:${typeof address === 'object' ? address.port : 0}`;
    close = () => app.close();
  });

  afterAll(async () => {
    await close();
  });

  it('wraps success responses in the shared envelope', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ status: true, statusCode: 200 });
    expect(body.data.service).toBe('SkillVaani');
    expect(body.data.sarvamConfigured).toBe(false);
  });

  it('serves the catalog with 11 TTS languages and both courses', async () => {
    const res = await fetch(`${baseUrl}/api/catalog`);
    const { data } = await res.json();
    expect(data.languages).toHaveLength(11);
    expect(data.courses.map((c: { id: string }) => c.id)).toEqual([
      'electrician-basics',
      'solar-technician',
    ]);
    expect(data.courses[0].lessonCount).toBe(10);
  });

  it('returns 404 envelope for unknown course', async () => {
    const res = await fetch(`${baseUrl}/api/courses/does-not-exist`);
    const body = await res.json();
    expect(res.status).toBe(404);
    expect(body.status).toBe(false);
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('answers a voice-lesson doubt with preserved technical terms', async () => {
    const res = await fetch(`${baseUrl}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: 'lesson-4',
        languageCode: 'en-IN',
        question: 'Why does the MCB trip again and again?',
      }),
    });
    const { data } = await res.json();
    expect(data.matched).toBe(true);
    expect(data.answer).toContain('MCB');
    expect(data.answer).toContain('overheating');
  });

  it('grades quiz answers and explains in selected language', async () => {
    const res = await fetch(`${baseUrl}/api/quiz/grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: 'lesson-4',
        questionId: 'q4-2',
        optionId: 'a',
        languageCode: 'hi-IN',
      }),
    });
    const { data } = await res.json();
    expect(data.correct).toBe(true);
    expect(data.explanation).toContain('MCB');
  });

  it('reports missing Sarvam key as 503 envelope', async () => {
    const res = await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello', languageCode: 'en-IN' }),
    });
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.status).toBe(false);
    expect(body.message).toContain('SARVAM_API_KEY');
  });

  it('lists community expert tips and awards reward points on approval', async () => {
    const submitRes = await fetch(`${baseUrl}/api/community`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contributorName: 'Vikram Singh',
        yearsExperience: 12,
        niche: 'Plumbing',
        equipmentType: 'Submersible Pump',
        brand: 'Kirloskar',
        languageCode: 'en-IN',
        practicalObservations: 'Check capacitor rating if pump hums without spinning.',
      }),
    });
    expect(submitRes.status).toBe(201);
    const { data: created } = await submitRes.json();
    expect(created.status).toBe('pending');
    expect(created.rewardPoints).toBe(0);

    const reviewRes = await fetch(`${baseUrl}/api/community/${created.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved', reviewNote: 'Verified' }),
    });
    expect(reviewRes.status).toBe(200);
    const { data: approved } = await reviewRes.json();
    expect(approved.status).toBe('approved');
    expect(approved.rewardPoints).toBe(50);
  });

  it('requires Sarvam key for Dual-LLM lesson generation', async () => {
    const res = await fetch(`${baseUrl}/api/lessons/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        niche: 'AC Repair',
        equipmentType: 'Split AC',
        brand: 'Godrej',
        problem: 'Check R22 refrigerant pressure',
        languageCode: 'hi-IN',
      }),
    });
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.status).toBe(false);
  });
});
