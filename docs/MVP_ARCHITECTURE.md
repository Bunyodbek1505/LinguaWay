# LinguaWay MVP architecture

## Scope
Phase 3 implements LW-01–04: a mobile-first 2D town, player movement, collisions, a restaurant, and a scripted three-goal English practice flow. No credentials or paid calls are needed for the local demo. The simulated waiter and session-only XP are labelled clearly; this is **not** a live AI product.

A1 and A2 use different introductory scripts. A learning loop is: explore → enter restaurant → talk to the NPC → order food → order a drink → request the bill → review fixed example feedback.

## Components
- `linguaway_front/src/App.tsx`: mobile shell, location and mission UI, practice session state.
- `src/game/`: Phaser 4 scenes, graphics, collision, camera and keyboard/touch controls.
- `src/features/conversation/`: deterministic demo state machine, menu, goal hints and chat.
- `linguaway_back/src/`: existing Node.js + grammY + Supabase/OpenAI endpoints; unchanged in this phase.
- `shared/`: existing TypeScript contract workspace.
- `api/`: existing Vercel adapters; unchanged.
- `supabase/`: existing migrations; unchanged.
- `tests/stage3.test.mjs`: deterministic dialogue, goal completion and movement/collision tests.

React and Phaser communicate through typed status events and explicit actions; scene code does not access private information or external AI services. The player positions, menu entries and goal matching are local prototype state only. Repeated practice resets the demo XP instead of accumulating a persistent balance. Original geometric artwork is rendered with Phaser graphics; no external image assets were added.

## Ordered roadmap
| ID | Scope | State |
| --- | --- | --- |
| LW-01 | Replace Vite starter with mobile-first interface | Phase 3 |
| LW-02 | Interactive town, movement, camera, collision | Phase 3 |
| LW-03 | Restaurant scene, NPC and menu | Phase 3 |
| LW-04 | Scripted dialogue, three goals, local feedback & XP | Phase 3 |
| LW-05 | Verify Telegram initData server-side; issue scoped session; learner/profile DB | Planned |
| LW-06 | Real AI scenario messages, server-authoritative state & feedback | Planned |
| LW-07 | Consent-based microphone, STT and TTS | Planned |
| LW-08 | Daily missions, persistent progress & idempotent XP | Planned |
| LW-09 | Integration/E2E/security checks and mobile Telegram device testing | Planned |
| LW-10 | Staging demo, release, video and verified evidence | Planned |

## Backend design for Phase 4 (not implemented)
Keep the modular Node backend and Vercel adapters. Verify signed Telegram initData and freshness server-side. Use an opaque expiring application session token stored hashed in the database, delivered with a secure transport and never exposed in application logs. Scope server queries to the validated learner; enable RLS with direct anonymous/authenticated access denied for server-only tables. Supabase service credentials are server-only; service-role access bypasses RLS, so ownership checks are mandatory. Existing AI route authorization must be adapted and tested, not bypassed.

Proposed tables: learners, auth_sessions, scenarios, practice_sessions, messages, feedback, missions, mission_progress, xp_events. Unique Telegram IDs, foreign keys, per-learner ownership, session expiry, unique XP event IDs and bounded retention are required. Do not persist raw recordings.

Planned API routes: POST /api/auth/telegram, GET /api/me, GET /api/missions, POST /api/practice/start, POST /api/practice/message, POST /api/transcribe (existing route, adapted), POST /api/speech, POST /api/practice/finish, GET /api/progress. Use shared, validated contracts. AI output is advisory; authoritative mission state and reward changes are checked by the server.

Implement text first, then STT and TTS behind approved configuration and rate/budget limits. Real AI, external service configuration, deployment, repository visibility, merging, or application submission are not authorized by this document.

## Acceptance
A visitor can open the browser prototype without tokens, see the town, walk to the entrance using keyboard or touchscreen, enter, reach the waiter, submit three appropriate replies, receive examples and see +30 demo XP. Unsupported replies must not move the mission forward. The player cannot walk through obstacles and can return to town. A restart resets local state. Run npm test, npm run lint, and npm run build; real Telegram and cross-device checks are later release requirements.
