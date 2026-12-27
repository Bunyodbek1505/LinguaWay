# LinguaWay roadmap

This roadmap distinguishes **verified demo behavior**, development-branch work and future release milestones. The public Netlify demo is playable; main is still a foundation and PRs #2–#5 are not merged. See the [readiness review](REPOSITORY_REVIEW.md). Tasks prioritize a secure, usable MVP before further gamification.

## Phase 0 — Open-source readiness and safety

- [ ] Review all tracked files and Git history for leaked secrets, sensitive logs, copyrighted images and third-party license obligations.
- [x] Owner selected MIT for original software; license and scope notice added on documentation PR #1.
- [ ] Finish third-party asset and dependency provenance review; review and merge the license into the default branch.
- [x] Playable product shell and scripted A1/A2 bistro experience verified in the public demo (implementation PR #2; not merged).
- [ ] Document supported run paths, environment variables and local setup.
- [x] Latest Netlify development branch passed install, unit/DB checks, lint, build and browser E2E in GitHub Actions run 21.
- [ ] Recheck the final intended release commit before publication.
- [x] Public scripted demo verified: 3/3 restaurant tasks, 30 demo XP.
- [ ] Add clear, substantive issue labels and genuine contribution pathways.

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
- [ ] Publish an architecture overview, contributor examples and issue templates.
- [ ] Collect voluntary feedback without claiming adoption that has not happened.
- [ ] Explore reusable educational components where genuinely helpful.

## Non-goals for the first MVP

- A full 3D open world, multiplayer economy or complex monetization.
- Collecting unneeded audio or sensitive learner data.
- Publishing untested AI-generated features as production-ready.

## Definition of done

Each milestone should be backed by a reproducible demonstration, documented setup, passing relevant tests and a review of privacy/security implications.
