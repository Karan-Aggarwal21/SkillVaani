# SkillVaani — Learn a Skill, Not a Language

Voice-first vocational learning platform for Indian technicians, workers, and rural learners, powered by **Sarvam AI**.

## Project Structure

```
d:\Study\sarvam-2
├── backend/              # NestJS 11 REST API (port 3000)
│   ├── data/             # catalog, progress, community tips, generated lessons, audio cache
│   └── src/
│       ├── common/       # Shared API response envelope & exception filter
│       ├── community/    # Expert voice-note knowledge base, Prism review & reward points
│       ├── config/       # Environment configuration
│       ├── courses/      # Curated bilingual vocational courses & 11 TTS languages
│       ├── learning/     # Dual-LLM lesson generator & context-aware doubt resolution
│       ├── progress/     # Learner preferences, completion & quiz scores
│       └── sarvam/       # Bulbul TTS, Saaras STT/STS & Token Factory LLM/Embeddings/Prism
├── frontend/             # Next.js 15 App Router + TypeScript + Tailwind UI (port 3001)
│   └── src/
│       ├── app/          # Layout, global Stitch styles, main app shell
│       ├── components/   # Onboarding, Dashboard, Lesson Player, Create AI, Ask Doubt, Quiz, Experts
│       ├── lib/          # Typed API client & TTS audio cache
│       └── types/        # Shared TypeScript interfaces
├── design/stitch/        # Stitch UI reference screens
├── docs/                 # Architecture, API, setup & Sarvam integration docs
└── .env                  # Single environment file (SARVAM_API_KEY & model settings)
```

## Setup & Run

```powershell
npm install
Copy-Item .env.example .env   # set SARVAM_API_KEY
npm run build
npm run build:frontend
```

Start both servers in separate terminals:

```powershell
# Terminal 1 — NestJS API (http://localhost:3000)
npm start

# Terminal 2 — Next.js UI (http://localhost:3001)
npm run start:frontend
```

For development with hot reload:
```powershell
npm run start:dev
npm run dev:frontend
```

## Test

```powershell
npm test
```
