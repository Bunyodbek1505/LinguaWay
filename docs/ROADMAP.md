# LinguaWay roadmap

This roadmap distinguishes **verified demo behavior**, development-branch work and future release milestones. The public Netlify demo was tested on December 26; this integrated source revision includes the game, gated services, safeguards and Netlify adapter from PRs #2–#5. See the [readiness review](REPOSITORY_REVIEW.md). Tasks prioritize a secure, usable MVP before further gamification.

## Phase 0 — Open-source readiness and safety

- [ ] Review all tracked files and Git history for leaked secrets, sensitive logs, copyrighted images and third-party license obligations.
- [x] Owner selected MIT for original software; license and scope notice integrated.
- [x] Remove unused starter graphics and inventory installed runtime dependency notices.
- [ ] Resolve any remaining upstream notice gaps before standalone distribution.
- [x] Playable product shell and scripted A1/A2 bistro experience verified in the public demo (implementation PR #2).
- [x] Document supported run paths, environment variables and local setup.
- [x] Latest Netlify development branch passed install, unit/DB checks, lint, build and browser E2E in GitHub Actions run 21.
- [x] Integrated local candidate passed 13 unit tests, four migrations/two SQL assertions, lint/typecheck/build and three Playwright browser tests.
- [x] Public scripted demo verified: 3/3 restaurant tasks, 30 demo XP.
- [x] Document meaningful contributor pathways and issue templates.

## Phase 1 — First usable learning experience (MVP)

- [ ] Define an accessible, mobile-first Telegram Mini App learning flow.
- [ ] Add scenario selection (e.g. ordering food, travel, shopping).
- [ ] Implement an end-to-end text conversation with safe server-side AI access.
- [ ] Provide short, level-appropriate correction and vocabulary feedback.
- [ ] Add a session end state and optional learner progress tracking.
- [ ] Test authentication, error handling, rate limits and data retention.
- [ ] Validate functionality in Telegram on representative Android and iOS devices.

## Phase 2 — Speech and learning quality

- [ ] Add consent-based microphone input and transcription.
- [ ] Evaluate transcription robustness in noisy environments.
- [ ] Add speech response only after cost, privacy, latency and accessibility reviews.
- [ ] Design repeatable feedback quality checks and learner-facing error recovery.
- [ ] Introduce multiple language and difficulty profiles when tested.

## Phase 3 — Sustainable contributors and community

- [ ] Label practical first contributions and provide setup help.
- [ ] Add unit, integration and end-to-end tests for core paths.
- [x] Include an architecture overview, contributor examples and issue templates.
- [ ] Collect voluntary feedback without claiming adoption that has not happened.
- [ ] Explore reusable educational components where genuinely helpful.

## Non-goals for the first MVP

- A full 3D open world, multiplayer economy or complex monetization.
- Collecting unneeded audio or sensitive learner data.
- Publishing untested AI-generated features as production-ready.

## Definition of done

Each milestone should be backed by a reproducible demonstration, documented setup, passing relevant tests and a review of privacy/security implications.
