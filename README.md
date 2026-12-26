# Gemini Key Hub

A self-hosted, multi-user pool for Google Gemini API keys. Real keys stay hidden on the server; people and AI
agents get their own hub API key, the hub picks a free Gemini key for every request, parks used-up keys until
Google resets them, and keeps a per-user wallet of usage. Runs free on Vercel + Neon Postgres. See SECURITY.md.

## Deploy your own
1. Fork this repo, import it in Vercel, add a Neon Postgres database (Vercel Marketplace) so `DATABASE_URL` is set.
2. Set the environment variables below (long random secrets), deploy, sign in as the admin.
3. Add keys (one per Google project), create users, users create API keys on the Connect page.

## (cloud / multi-user details)

Next.js on Vercel + Postgres (Neon). Admin + users with login, per-user daily request limit, usage (requests, tokens, which keys),
key rotation (least-recently-used), used-up keys parked with reset time, one caller per key at a time.

## Environment variables (Vercel -> Settings -> Environment Variables)
- `DATABASE_URL`     Postgres connection string (Neon). Without it, a local PGlite database in ./.data is used (dev/tests only).
- `KEY_ENC_SECRET`   long random string; encrypts the Gemini keys in the database. LOSE IT = keys unreadable. Never change it.
- `SESSION_SECRET`   long random string; signs login cookies.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`  only used ONCE, to create the first admin when the users table is empty.
- `CRON_SECRET`      random string; Vercel Cron sends it to /api/cron/daily (re-checks rejected keys, prunes old logs).
- `USAGE_KEEP_DAYS`  optional, default 180.
- `ALLOW_LEASE`      optional; `1` re-enables raw-key lease mode for the admin (off by default).
- `GEMINI_UPSTREAM`  optional (tests): override the Gemini base URL.

## Local
`npm install && npm run build && npm test`   (tests use a fake Gemini server; no real quota)
`KEY_ENC_SECRET=... SESSION_SECRET=... ADMIN_USERNAME=... ADMIN_PASSWORD=... npm run dev`  -> http://127.0.0.1:3100

## For users and AI agents
- Admin creates users (no sign-up). A user signs in, makes an API key (`hub_...`) on the Connect tab.
- Wallet: daily limit on shared-pool requests; keys a user contributes are used for them first and are not limited
  (private by default; the owner can share them with everyone).
- Three ways in: hub style `/v1/generate`, OpenAI style `/v1/chat/completions` (model `auto`), Gemini style
  `/v1beta/models/<model>:generateContent` with `x-goog-api-key: hub_...`. Agents should read `/v1/help` first.
- Use in AI apps: a hub key works as an OpenAI-compatible key (base URL `<hub>/v1`, model `auto`) or as a Gemini key
  (base URL `<hub>`, key in `x-goog-api-key` or `?key=`). Unknown model names are served by the hub's own models.
- Voice: `/v1/audio/speech` (OpenAI style) -> WAV from Gemini TTS. Embeddings: `/v1/embeddings` or Gemini `:embedContent`.
- Admin: request log (errors filter), bulk key add, fetch model list from Google, CSV usage export, per-user per-minute limit,
  same-Google-project check on every new key (Files API marker), sessions reset on password change.
- 503 answers list `alternatives` (models that work now) and send `Retry-After`.

## Using it from a script
POST /v1/generate  {"models": ["gemini-3.1-flash-lite"], "body": {...Gemini request...}}  with  Authorization: Bearer hub_...
Response = Gemini's JSON plus `_hub: {model, key_tail, attempts, tokens}`. 429 = your daily limit, 503 = no key free (`next_available_at`).
Admin-only: /v1/lease (+ /v1/lease/<id>/release) hands the raw key to your own scripts.

## Limits of the Vercel version
No waiting queue (a request that finds no free key returns 503 + next_available_at; the client retries). One request must finish in <60 s.
Not built: same-Google-project duplicate detection.

## Sections, projects and limits
- **Sections**: one section per free AI provider (Gemini, Groq, OpenRouter, ...). Each section lists its own keys and that provider's free limits.
- **Overview**: shows a combined limit (all keys in all sections added together) for requests and tokens.
- **What's free + planner** (Sections page): lists what each provider gives for free and works out how many keys you need for your target load.
  For Google (Gemini), free limits count per Google Cloud project, not per key, so the planner tells you how many Google projects you need. Several keys in one project share one limit.
- **Projects**: every hub API key must say who it is for (a project). Each project shows its own requests, tokens and failures, split by section, model, key and day.
- **Key scopes**: a hub API key can be limited to chosen sections; requests to other sections are refused.
- **Where hub API keys work**: only on `/v1` (OpenAI style) and `/v1beta` (Gemini style). They do not work on `/api` (the admin panel API, which needs an admin login).
