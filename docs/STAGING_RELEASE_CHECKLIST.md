# LinguaWay — private pilot and MVP release checklist

**Status: not released.** This repository contains a playable local prototype and a gated Telegram/AI/voice implementation. Automated tests use synthetic identities and provider responses; a real hosted pilot is still required. No hosted migration, paid provider call, deployment protection change, production merge, public repository change, release tag or Claude application has been performed.

## Local validation

**Verified on 2026-12-26:** 9/9 Node tests, four PostgreSQL migrations plus two SQL assertion scripts, 3/3 Chromium E2E tests (desktop guest, mobile touch guest, synthetic-service live UI), lint, server typecheck and build passed. npm audit reported zero known vulnerabilities after upgrading ws to the patched release. Common secret-pattern scan of the working source found zero matches; a full history/license review remains required before making the repository public.

- Node 24: npm ci; npm test; npm run test:db; npm run lint; npm run build.
- Playwright: install Chromium, then npm run test:e2e. Guest browser and mobile touch flows are independent of live services. The live UI test intercepts all service calls and verifies microphone-denial fallback, recording/transcript review, audio fixture playback, HELP, daily mission, reload and XP.
- In-memory PostgreSQL (PGlite) runs actual migrations with throwaway fixtures as service_role; SQL tests verify RLS/grants, replay, ownership, illegal transitions, stale requests, idempotent rewards and aggregate cap.
- Run npm audit before release. A zero result is a point-in-time registry report, not a security guarantee.
- A ~490 KB gzip Phaser-heavy initial JS bundle is a performance risk for slower mobile devices; do not claim fast real-device performance until measured.

## Staging blockers and approval gates

1. Netlify project: create or select exactly one owner-authorized private pilot site linked to the existing personal GitHub repo; keep production settings untouched until acceptance. Root `netlify.toml` sets Node 24, `npm run build`, `linguaway_front/dist` and `netlify/functions`. Confirm Preview/branch environment settings and current plan credit/billing before deployment. The previous Vercel preview redirected a signed-out browser to login; on 2026-12-26 the owner chose Netlify instead. Do not delete the previous hosting/account without separate approval. Confirm the exact HTTPS Netlify deploy URL opens inside Telegram and the webhook is reachable without host authentication blocking Telegram. [Netlify Functions](https://docs.netlify.com/build/functions/overview/) · [Netlify environment scopes](https://docs.netlify.com/build/functions/environment-variables/).
2. Supabase: identify a disposable staging project, confirm migration history and backup/snapshot strategy, check pending migrations in read-only dry-run, then ask for approval to apply only `20261226000000_learning_mvp.sql` and `20261226000001_pilot_budget.sql` if the initial migrations are already present. Never reset a linked remote database. [Official migration guide](https://supabase.com/docs/guides/deployment/database-migrations).
3. Telegram: confirm test bot and HTTPS Mini App URL, whitelist the approved adult tester's numeric Telegram user ID in server environment; max five IDs. Do not reveal bot token, webhook secret, Supabase service key, session token or OpenAI key. Confirm webhook configuration before any change; never reconfigure a production bot for a pilot.
4. Provider: verify current model availability and project billing controls before enabling. Current recommended config: `OPENAI_TEXT_MODEL=gpt-6-luna`, `OPENAI_STT_MODEL=gpt-transcribe`, `OPENAI_TTS_MODEL=gpt-realtime-2.1-mini`, `OPENAI_TTS_VOICE=alloy`. [Model retirement schedule](https://developers.openai.com/api/docs/deprecations) lists 2027-01-14 for gpt-4.1-mini and 2027-01-06 for gpt-4o-mini-tts. Realtime TTS uses a new WebSocket endpoint, not the legacy Speech API. No actual model calls were made during local verification.
5. Feature flags: keep `LINGUAWAY_TELEGRAM_AUTH_ENABLED=false`, `LINGUAWAY_LIVE_AI_ENABLED=false`, and `LINGUAWAY_LEGACY_AI_ENABLED=false` until approval. Pilot requires `LINGUAWAY_PILOT_TELEGRAM_IDS` and `LINGUAWAY_PILOT_DAILY_REQUEST_LIMIT` (recommend 6 for one adult tester's initial trial; default 12, max 60). Database atomically caps total paid-generation attempts across all testers at the chosen cap, plus per-user rate limits. The request cap is **not** a hard currency cap. Use a separately approved OpenAI test project and spending/usage controls. One 3-turn text + 20-second transcription + two short audio replies is an estimated sub-$0.10 trial under the recommended models and typical tokens; actual audio length/model usage determines charges. [Text model pricing](https://developers.openai.com/api/docs/models/gpt-6-luna), [STT pricing](https://developers.openai.com/api/docs/models/gpt-transcribe), [Realtime pricing](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini).

## Real-device acceptance (not yet completed)

- [ ] In Telegram on Android, open the approved test bot Mini App without a hosting login wall; only allowlisted user succeeds.
- [ ] Repeat on iOS; selected A1/A2 level, game movement and on-screen controls work; responsive layout remains readable.
- [ ] Place an order with typed English, receive actual scenario-bound feedback, and check that HELP gives English/Uzbek bill phrase.
- [ ] Test microphone permission denied, then text-only completion; no raw audio persists.
- [ ] Record a short English order with explicit consent, confirm actual transcript, correct before send, listen to generated assistant voice.
- [ ] Choose drink, ask for bill, confirm exact total and one 30 XP award. Retry a message and reopen the app: transcript and saved XP must remain consistent, never double awarded.
- [ ] Verify 503 feature-disabled behavior and 401/403 ownership/allowlist, 429 rate/cap, safe error UI and sanitized logs. Do not intentionally hit paid caps repeatedly just to demonstrate them; local tests already assert them.
- [ ] Measure request latency, provider spend, browser performance on actual devices. Record genuine results, screenshots and a short live demo, explicitly mark remaining limitations.
- [ ] Agree on text retention, deletion process, data policy, consent, and asset/license rights before any public access or use by minors/students. Use only adult owner/tester synthetic or voluntary non-sensitive inputs for initial pilot.

## Release sequence (separate approval required)

Review stacked branches and CI. PR #1 contains initial OSS docs and must be refreshed for verified actual state. PR #2 implements town/restaurant; PR #3 implements learning services; Phase 5 hardens/test covers pilot. Merge approved changes in order, retarget dependent PRs where necessary, verify exact main commit and deployed test result; then, only after the real pilot passes and owner approval, cut v0.1.0. Do not publish a public repository or claim a release before licensing and history checks.

## Netlify transport migration (2026-12-26)

The native function exposes the same 12 API paths on one deploy bundle. Existing Node HTTP behavior is retained through the shared router; only the transport layer changes. Telegram webhook secret is checked before grammY initialization, binary STT bodies are streamed with the same size limit, and WAV responses retain their MIME type. Vercel-specific adapters and config are retired in this branch; historical builds remain untouched.

Netlify CLI 27.33.0 built the function locally for Node.js 24 and generated a deployment manifest containing all 12 routes. The extracted bundle returned HTTP 200 from the health handler. Netlify Dev offline verified root 200, /api/health 200, wrong method 405 and disabled legacy AI 503. 12/12 Node tests, four migrations and two SQL assertions, lint/typecheck/build, and all three Playwright E2E tests through the local Netlify Dev proxy passed. These are local emulator/bundle checks, not a hosted deployment or real service verification.

A working demo demonstrates a product, not open-source ecosystem dependence. The Claude OSS application must report only verified facts; no fabricated adoption, downloads, contributors or duplicate applications.
