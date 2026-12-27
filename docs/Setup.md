# Setup

## Requirements

- Node.js >= 20 (verified on v22.19.0)
- npm >= 10
- Sarvam API key for voice features (optional for catalog, progress, quiz and UI preview)

## Run

```powershell
cd D:\Study\sarvam-2
npm install
Copy-Item .env.example .env
# Edit .env and set SARVAM_API_KEY=<your key>
npm run build
npm start
```

Open `http://localhost:3000`.

Development with watch:

```powershell
npm run start:dev
```

`dotenv` loads `.env` from the current directory and from its parent, so `.env` at the repo root works for both `npm start` and `npm run start --workspace backend`.

## Test

```powershell
npm test
```

Six integration tests in `backend/src/app.spec.ts` cover the response envelope, catalog, 404 errors, doubt matching, quiz grading, and missing-key handling.

## Environment variables

See `.env.example`.

| Variable | Default | Purpose |
|---|---|---|
| `SARVAM_API_KEY` | empty | Required for TTS/STT; 503 when absent |
| `PORT` | `3000` | HTTP port |
| `SARVAM_BASE_URL` | `https://api.sarvam.ai` | Override for proxy/testing |
| `SARVAM_TTS_MODEL` | `bulbul:v4-flash` | Low-latency multilingual TTS |
| `SARVAM_STT_MODEL` | `saaras:v4` | Speech-to-text for voice doubts |
| `AUDIO_CACHE_DIR` | `backend/data/audio-cache` | Cached TTS audio |
| `WEB_ROOT` | `web/` | Static UI directory |

## Verify live

```powershell
(Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/health).Content
```

With a valid key, `sarvamConfigured` becomes `true` and all Listen / Ask Doubt buttons speak.
