# Status

## Built in v1

- [x] Stitch design system and five screens implemented in `web/` (onboarding, dashboard, lesson player, ask doubt, quick quiz) with shared bottom navigation.
- [x] NestJS backend with one JSON response envelope for all API responses (`ApiResponseInterceptor` + `ApiExceptionFilter`).
- [x] Authored bilingual (`en-IN`, `hi-IN`) course catalog: Electrician Basics (10 lessons) and Solar Technician (8 lessons), each with parts, key terms, doubts, and quiz questions.
- [x] Sarvam TTS proxy (`bulbul:v4-flash`) with REST + streaming endpoints, SHA-256 disk audio cache, pace/speaker/codec validation, 11 languages.
- [x] Sarvam STT proxy (`saaras:v4`) for voice doubt recording.
- [x] Voice Q&A (`POST /api/ask`): audio or typed question, keyword + key-term matching, fallback to lesson script, auto-spoken answer.
- [x] Quiz grading with localized explanation and score persistence.
- [x] Learner progress persisted in `backend/data/progress.json`.
- [x] Integration tests (6 passing), production build, documented setup and architecture.

## Not yet built

- Document AI ingestion from PDFs/scans (optional supporting feature).
- Full localized lesson scripts for the other 9 Indic languages; they currently fall back to `en-IN` text spoken with their own TTS language/speaker.
- Real learner authentication; `demo-learner` is a single local profile.
- TinyFish free web grounding active only when `TINYFISH_API_KEY` is set in `.env`.
- Free-form doubt answering without web evidence; v1 uses curated keyword matching over lesson doubts and key terms, plus optional Sarvam-conversation fallback.
- Native mobile app shell (API boundary is ready for it).

## Verification

- `npm run build` — passes.
- `npm test` — 6/6 pass.
- `GET /api/health`, `/api/catalog`, `/api/progress`, `/`, `/app.js` — verified live on `http://localhost:3000`.
