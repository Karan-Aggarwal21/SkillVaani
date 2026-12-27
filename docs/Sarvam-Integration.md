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
