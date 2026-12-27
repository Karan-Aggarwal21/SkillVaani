# Design

UI comes from Google Stitch project `3309921585540488747` — "SkillVaani Voice Vocational Learning UI" (390px mobile frame).

Reference screenshots: `design/stitch/stitch-ref-1.png` … `stitch-ref-5.png`.

## Design tokens

Copied verbatim from the Stitch Tailwind config into `web/index.html`:

- Palette: `light-primary` `#004337`, `light-primary-container` `#0F5C4D`, `light-secondary` `#944A00`, `light-secondary-container` `#FF9238`, `saffron-soft` `#FFEDE4`, `primary-soft` `#E9F3EE`, `light-surface` `#FCF9F4`, `success-container` `#DCFCE7`, `light-error-container` `#FFDAD6`.
- Fonts: `Yrsa` (display/headline), `Merriweather Sans` (title/body/label), `Spline Sans Mono` (numbers), `Material Symbols Outlined` (icons).
- Radii: `sm` 8px, `DEFAULT` 12px, `md` 16px, `lg` 20px, `xl` 24px, `full` 9999px.
- Spacing: `gutter-xs` 4px, `gutter-sm` 8px, `gutter-md` 12px, `gutter-lg` 16px, `gutter-xl` 24px, `page-margin` 16px.
- Touch targets: 44px minimum for chips/buttons, 56px for primary CTAs, 48px+ for transport controls.

## Screen mapping

| # | Stitch screen | Route / state screen | Implementation |
|---|---|---|---|
| 1 | 1. Language & Course Onboarding | `onboarding` | Language grid (11 TTS codes), course cards, Listen button, Start Learning CTA |
| 2 | 2. Home / Course Dashboard | `dashboard` | Progress card with real completion %, Continue Lesson CTA, lesson list with status |
| 3 | 3. Lesson Player | `lesson` | Hero art, 3-part player, seek/repeat/speed 0.75x/1x/1.25x, key terms with Listen, Ask your doubt, Mark as understood |
| 4 | 4. Ask Doubt (Voice Q&A) | `ask` | Concentric mic ring with pulse, voice capture, typed fallback, suggestion chips, answer card with Listen Answer |
| 5 | 5. Quick Quiz | `quiz` | Progress dots, Listen Question, large option cards, supportive feedback, score summary |

Shared bottom navigation: Learn / Ask Doubt / Revise.

## Adaptations from Stitch mock

- Stitch screens were static mockups. All controls in `web/app.js` call the NestJS API.
- Course/hero photography from Stitch base64 images is replaced by themed gradient art with Material icons so the UI has no binary asset dependency.
- Onboarding shows all 11 Sarvam TTS languages in a scrollable grid (Stitch showed 4).
- Ask Doubt adds a small typed-question input as fallback when microphone access is unavailable.
