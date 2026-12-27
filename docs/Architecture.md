# Architecture

## Overview

One NestJS process hosts the REST API and the static web UI. This keeps the first version simple and leaves a clean API boundary for a native mobile app later.

```mermaid
flowchart LR
  Browser[Web UI - 5 Stitch screens] -->|REST JSON / FormData| API[NestJS API :3000]
  API --> Catalog[CoursesService\ndata/catalog.json]
  API --> Progress[ProgressService\ndata/progress.json]
  API --> Learning[LearningService\ndoubt matching + quiz grading]
  API --> Sarvam[SarvamService\nTTS / STT proxy + disk cache]
  Sarvam -->|text-to-speech / speech-to-text| SarvamCloud[Sarvam AI API]
  API --> Static[web/ index.html, styles.css, app.js]
```

## Directory layout

| Path | Role |
|---|---|
| `web/` | Vanilla JS single-page UI built from the Stitch design tokens; no build step |
| `backend/src/main.ts` | Nest bootstrap, validation pipe, `.env` loading, static web host and SPA fallback |
| `backend/src/common/api-response.ts` | `ApiResponseInterceptor` + `ApiExceptionFilter` enforcing one JSON envelope |
| `backend/src/config/env.ts` | `EnvService` reading port, Sarvam credentials, models, cache and web root |
| `backend/src/courses/` | Catalog types, service, controller, `backend/data/catalog.json` |
| `backend/src/progress/` | Demo learner preferences, completion, quiz scores in `backend/data/progress.json` |
| `backend/src/sarvam/` | Sarvam TTS/STT proxy, audio cache, DTO validation, controller |
| `backend/src/learning/` | Doubt answer resolution (keyword + key-term match, fallback to lesson script) and quiz grading |
| `design/stitch/` | Stitch reference screenshots for the five screens |
| `docs/` | This documentation vault |

## Data model

`backend/data/catalog.json` holds 11 Sarvam TTS languages, 2 courses (Electrician Basics: 10 lessons; Solar Technician: 8 lessons) and, per lesson:

- `parts[]` — chapter label and script in `en-IN` and `hi-IN`
- `keyTerms[]` — technical term plus simple meaning, kept in English/Devanagari
- `doubts[]` — keyword triggers and short localized answers
- `quiz[]` — question, three options with Material icon names, correct option, explanation

Only `en-IN` and `hi-IN` have authored scripts so far. `localize()` falls back to `en-IN` for the other nine TTS languages.

`data/progress.json` stores `languageCode`, `courseId`, `currentLessonId`, `completedLessonIds`, `quizScores`, `updatedAt`. Defaults match the Stitch dashboard (3 of 10 lessons done, Lesson 4 active).

## Key flows

1. **Onboarding** → `POST /api/progress/preferences` stores language + course → dashboard.
2. **Lesson playback** → `GET /api/catalog` provides scripts → `POST /api/tts` returns base64 MP3, cached on disk by hash of `(model, text, language, speaker, pace, codec, sampleRate)` → browser plays via `data:` URL. Changing speed re-synthesizes with a different `pace`.
3. **Ask Doubt** → browser `MediaRecorder` sends WebM to `POST /api/ask` → `SarvamService.transcribe()` (`saaras:v4`) → keyword matching against lesson doubts/key terms → answer spoken via `POST /api/tts`. Typed questions and suggestion chips skip STT.
4. **Quick Quiz** → `POST /api/quiz/grade` returns correctness + localized explanation; explanation is spoken via TTS; score saved via `POST /api/progress/lessons/:id/quiz-score`.

## Security and boundaries

- `SARVAM_API_KEY` stays server-side; never shipped to the browser.
- Input validation runs at every API boundary with `class-validator` and `ValidationPipe({ whitelist: true, transform: true })`.
- TTS text capped at 2500 characters (Sarvam REST limit), `pace` bound to `0.5..2.0`, language and speaker validated against the catalog / `bulbul:v4-flash` persona list.
- Browser renders all server/user text through `esc()`.
