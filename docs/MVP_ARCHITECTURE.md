# LinguaWay MVP architecture

## Scope
Phase 3 implements LW-01–04: a mobile-first 2D town, player movement, collisions, a restaurant, and a scripted three-goal English practice flow. No credentials or paid calls are needed for the local demo. The simulated waiter and session-only XP are labelled clearly; this is **not** a live AI product.

A1 and A2 use different introductory scripts. A learning loop is: explore → enter restaurant → talk to the NPC → order food → order a drink → request the bill → review fixed example feedback.

## Components
- `linguaway_front/src/App.tsx`: mobile shell, location and mission UI, practice session state.
- `src/game/`: Phaser 4 scenes, graphics, collision, camera and keyboard/touch controls.
- `src/features/conversation/`: deterministic demo state machine, menu, goal hints and chat.
- `linguaway_back/src/`: Node.js + grammY + Supabase/OpenAI endpoints and learning modules.
- `shared/`: existing TypeScript contract workspace.
- `netlify/functions/api.ts`: native Fetch function with explicit paths for auth, practice, progress, voice and webhook.
- `netlify.toml`: repository-root build/publish/functions configuration.
- `supabase/`: base and learning migrations.
- `tests/stage3.test.mjs`: deterministic dialogue, goal completion and movement/collision tests.
- `tests/stage4.test.mjs`: signed Telegram fixtures, deterministic mission checks and mock-provider HTTP tests.
- `tests/stage4.sql`: PostgreSQL RLS, transaction, ownership, replay, rate, and XP assertions.

React and Phaser communicate through typed status events and explicit actions; scene code does not access private information or external AI services. The player positions, menu entries and goal matching are local prototype state only. Repeated practice resets the demo XP instead of accumulating a persistent balance. Original geometric artwork is rendered with Phaser graphics; no external image assets were added.

## Ordered roadmap
| ID | Scope | State |
| --- | --- | --- |
| LW-01 | Replace Vite starter with mobile-first interface | Phase 3 |
| LW-02 | Interactive town, movement, camera, collision | Phase 3 |
| LW-03 | Restaurant scene, NPC and menu | Phase 3 |
| LW-04 | Scripted dialogue, three goals, local feedback & XP | Phase 3 |
| LW-05 | Verify Telegram initData server-side; issue scoped session; learner/profile DB | Implemented, local verified |
| LW-06 | Real AI scenario messages, server-authoritative state & feedback | Implemented, provider fixture only |
| LW-07 | Consent-based microphone, STT and TTS | Implemented, provider fixture only |
| LW-08 | Daily missions, persistent progress & idempotent XP | Implemented, local DB verified |
| LW-09 | Integration/E2E/security checks and mobile Telegram device testing | Local automated checks prepared; real Telegram devices pending |
| LW-10 | Staging demo, release, video and verified evidence | Pilot gate pending; not released |

## Backend implementation for Phase 4 (feature-gated)
Keep the modular Node backend; the Netlify Fetch adapter and local Node HTTP server share the application dispatcher. Verify signed Telegram initData and freshness server-side. Use an opaque expiring application session token stored hashed in the database, delivered with a secure transport and never exposed in application logs. Scope server queries to the validated learner; enable RLS with direct anonymous/authenticated access denied for server-only tables. Supabase service credentials are server-only; service-role access bypasses RLS, so ownership checks are mandatory. Existing AI route authorization must be adapted and tested, not bypassed.

Implemented tables: learners, auth_sessions, scenarios, practice_sessions, messages, feedback, missions, mission_progress, xp_events. Unique Telegram IDs, foreign keys, per-learner ownership, session expiry, unique XP event IDs and bounded retention are required. Do not persist raw recordings.

Implemented API routes: POST /api/auth/telegram, GET /api/me, GET /api/missions, POST /api/practice/start, POST /api/practice/message, POST /api/transcribe (existing route, adapted), POST /api/speech, POST /api/practice/finish, GET /api/progress. Shared contracts, bounded inputs, server-side ownership and verified request IDs are used. AI output is advisory; authoritative mission state and reward changes are checked by the server and an atomic PostgreSQL RPC.

Text, STT and TTS are behind explicit feature gates. No paid call or hosted migration was executed in Phase 4. Real AI, external service configuration, deployment, repository visibility, merging, or application submission are not authorized by this document. The old generic AI endpoints require their own disabled-by-default compatibility flag.

The learning schema keeps a hashed opaque token (12h), hashed one-time Telegram claim, and no raw Telegram payload. Client auth tokens are held in sessionStorage for refresh and bound to the SHA-256 fingerprint of the current signed Telegram launch payload; a new launch must validate again. Daily missions rotate over three restaurant objectives at UTC midnight. A practice session is unique by learner/day; the database checks step transitions, optimistic version, ownership and request id, and atomically grants one XP reward. AI budget is at most 10 requests per minute and 60/day per learner, plus a fail-closed pilot allowlist (max 5 IDs) and atomic aggregate request limit (default 12/day). Real provider costs still require owner-approved spend limits. Raw audio is not persisted; transcripts are only submitted after user review.

## Acceptance
A visitor can open the browser prototype without tokens, see the town, walk to the entrance using keyboard or touchscreen, enter, reach the waiter, submit three appropriate replies, receive examples and see +30 demo XP. Unsupported replies must not move the mission forward. The player cannot walk through obstacles and can return to town. A restart resets local state. Run npm test, npm run lint, and npm run build; real Telegram and cross-device checks are later release requirements.

## Phase 4 verification and deployment gate

Run `npm test`, `npm run lint`, and `npm run build`. In a throwaway local PostgreSQL instance with migrations installed, run `psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/stage4.sql`; it rolls back fixture rows. PGlite local PostgreSQL verified the same SQL without hosted calls. Keep both feature flags false until owner approval. Real Telegram Android/iOS login, voice permission denied fallback, speech playback, daily completion, reopen/persistent XP and model feedback quality require a real staging pilot. Check data retention, device/browser compatibility, provider budget and API response limits before a public release.

## Phase 5 release hardening

The recommended model configuration is now gpt-6-luna, gpt-transcribe and gpt-realtime-2.1-mini. The Realtime connection uses server-side authorization headers, bounded PCM WAV generation and one out-of-band response; failures or timeouts do not return partial audio. The old compatibility route remains disabled during the pilot. See [release checklist](STAGING_RELEASE_CHECKLIST.md).
