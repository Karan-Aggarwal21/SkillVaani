# API

Base path: `/api` on `http://localhost:3000`.

## Response envelope

Every JSON response uses one shape, enforced by `ApiResponseInterceptor` and `ApiExceptionFilter`.

Success:

```json
{
  "status": true,
  "statusCode": 200,
  "data": {}
}
```

Error:

```json
{
  "status": false,
  "statusCode": 400,
  "message": "Unsupported language_code: xx-IN",
  "error": { "code": "BAD_REQUEST", "details": [] }
}
```

`GET /api/tts/stream` is the only non-enveloped endpoint; it streams raw audio bytes with `Content-Type: audio/mpeg`.

## Endpoints

| Method | Path | Body / Query | Returns |
|---|---|---|---|
| GET | `/api/health` | — | `ok`, `ttsModel`, `sttModel`, `sarvamConfigured` |
| GET | `/api/catalog` | — | `languages[]`, `courses[]` (course summary + `lessonCount`) |
| GET | `/api/courses/:courseId` | — | Full course with lessons |
| GET | `/api/courses/:courseId/lessons/:lessonId` | — | Single lesson |
| GET | `/api/progress` | — | Learner progress state |
| POST | `/api/progress/preferences` | `{ languageCode?, courseId?, currentLessonId? }` | Updated state |
| POST | `/api/progress/lessons/:lessonId/complete` | — | Updated state; advances `currentLessonId` |
| POST | `/api/progress/lessons/:lessonId/quiz-score` | `{ correct, total }` | Updated state |
| POST | `/api/tts` | `{ text, languageCode, speaker?, pace?, codec? }` | `audioBase64`, `mimeType`, `codec`, `requestId`, `cached` |
| GET | `/api/tts/stream` | `?text=&languageCode=&speaker=&pace=&codec=` | Raw audio stream |
| POST | `/api/stt` | multipart `file`, optional `languageCode` | `transcript`, `languageCode`, `requestId` |
| POST | `/api/ask` | multipart `file` + `lessonId`,`languageCode` **or** JSON `{ lessonId, languageCode, question }` | `question`, `answer`, `matched`, `fromAudio`, `suggestions[]` |
| POST | `/api/quiz/grade` | `{ lessonId, questionId, optionId, languageCode }` | `correct`, `correctOptionId`, `explanation` |

## Validation rules

- `text`: non-empty, max 2500 characters.
- `languageCode`: one of the 11 catalog TTS codes (`en-IN`, `hi-IN`, `mr-IN`, `ta-IN`, `bn-IN`, `te-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `od-IN`).
- `pace`: `0.5..2.0`, default `1`.
- `codec`: `mp3` (default), `wav`, `aac`, `opus`.
- `sampleRate`: default 24000; stream caps at 24000 Hz.

## Error cases

| Status | Cause |
|---|---|
| 400 | Missing/invalid field, text over 2500 chars, unsupported language/codec/pace |
| 404 | Unknown course, lesson, question, or API route |
| 502 | Sarvam upstream returned non-2xx or empty audio |
| 503 | `SARVAM_API_KEY` not configured (TTS/STT/voice ask) |
