# Sarvam Integration

## Product mapping

- **TTS (`bulbul:v4-flash`) — core learner-facing feature.** Every lesson part, key term meaning, question, explanation, and voice answer is spoken through Sarvam TTS in the learner's chosen language.
- **STT (`saaras:v4`) — Ask Doubt voice input.** Browser records the question; Sarvam transcribes it before doubt matching.
- **Document AI — optional supporting feature for later.** Intended only for ingesting technical course PDFs/scans into lesson scripts. Not wired in v1; v1 uses the authored `backend/data/catalog.json`.

## TTS details

- Endpoint: `POST /text-to-speech`, header `api-subscription-key`, body fields `text`, `language_code`, `model`, `speaker`, `pace`, `output_audio_codec`, `speech_sample_rate`, `enable_preprocessing`.
- Streaming variant: `POST /text-to-speech/stream` (default MP3, sample rate <= 24000 Hz), proxied by `GET /api/tts/stream`.
- Response: `{ audios: [base64...], request_id }`.
- REST limit: 2500 characters per `text`.
- `bulbul:v4-flash` uses persona speaker IDs, not v3 short names like `shubh`. Personas chosen per language in `catalog.json` and verified against `sarvam_code_speakers`. For `ml-IN` and `od-IN` v4-flash has no dedicated persona; `simran_en_narration` is used with `language_code` set.

### Supported languages (11)

`en-IN`, `hi-IN`, `mr-IN`, `ta-IN`, `bn-IN`, `te-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `od-IN`.

## STT details

- Endpoint: `POST /speech-to-text`, `multipart/form-data`, header `api-subscription-key`.
- Fields: `file`, `model=saaras:v4`, `language_code` (or `unknown`), `mode=transcribe`.
- WebM from `MediaRecorder` is accepted directly.
- Response: `{ transcript, language_code, request_id }`.

## Caching and cost control

`SarvamService.synthesize()` hashes `(model, text, languageCode, speaker, pace, codec, sampleRate)` with SHA-256 and stores `<hash>.mp3` plus `<hash>.json` under `backend/data/audio-cache`. Repeat plays, key-term explanations, and quiz feedback reuse cached audio without another Sarvam call. Changing voice speed changes `pace`, so it produces a separate cached entry.

## Technical-term preservation

Scripts keep technical terms (MCB, Overload, Phase, Neutral, Earthing, MPPT, DC/AC, Capacitor) in their standard form; only surrounding explanation is simplified. Doubt answers and key-term lookups surface the term first, then the simple meaning.

## Web grounding (TinyFish)

`POST /v2/chat/completions` is closed-book: Sarvam removed wiki grounding for `sarvam-105b` and does not offer built-in web search on `/v2`. Without external evidence, the Research LLM invents plausible specs for unknown or fictional equipment.

`WebSearchService` (`backend/src/learning/web-search.service.ts`) calls TinySearch (`GET https://api.search.tinyfish.ai`, header `X-API-Key: TINYFISH_API_KEY`) before Stage 1 lesson generation. Free Hobby allowance: 500 searches/hour, 30 requests/min; TinyFetch adds 1,000 URLs/day. Results cache in memory for one hour. Without a key or on upstream failure, search returns `[]` and generation continues with abstention rules rather than throwing.

`LessonGeneratorService` injects web snippets and URLs into the research prompt and requires `sources` plus `unverified` in `ResearchBrief`. The prompt forbids invented specs, asks the model to state unavailable specifications explicitly, and sets `unverified` only when general claims lack supporting evidence; `researchSummary` gets an `[Unverified]` prefix in that case. `GeneratedLesson.webSources` exposes the citations in the UI. `LearningService.ask()` also instructs the conversation model not to invent model-specific values.
