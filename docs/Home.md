# SkillVaani — Documentation Index

SkillVaani converts technical vocational courses into simplified, interactive regional-language voice lessons. Technical terms stay intact; the explanation around them becomes simple and spoken.

## Docs

- [[Architecture]] — system structure, data flow, modules, storage
- [[API]] — REST endpoints and the shared response envelope
- [[Setup]] — install, configure `SARVAM_API_KEY`, run, test
- [[Sarvam-Integration]] — TTS/STT models, languages, speakers, caching, Document AI scope, TinyFish web grounding
- [[Design]] — Stitch design system tokens and the five screens
- [[Status]] — what is built in v1 and what comes next

## Quick start

```powershell
npm install
Copy-Item .env.example .env   # set SARVAM_API_KEY
npm start
```

Open `http://localhost:3000`.

## Design source

Google Stitch project `3309921585540488747` — "SkillVaani Voice Vocational Learning UI".
Screen exports and reference screenshots live in `design/stitch/`.
