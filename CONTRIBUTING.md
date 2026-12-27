# Contributing to LinguaWay

Thank you for your interest in making language practice more accessible. LinguaWay is in early development. The default branch contains the technical foundation; a playable scripted restaurant demo is available at https://jade-zabaione-eaf2e5.netlify.app/, with the game and gated server features in open PRs #2–#5. Use the actual branch's README and keep live services disabled unless approved.

## Before contributing

- Open an issue to discuss substantial changes before investing time in implementation.
- Follow the setup instructions in [README.md](README.md), using Node.js 24 and npm.
- Copy `.env.example` to `.env.local`, and **never commit real tokens, audio recordings, learner data, or credentials**.
- Original project code and documentation on this review branch have an owner-approved [MIT license](LICENSE). Check [third-party notices](THIRD_PARTY_NOTICES.md) before using external material. By contributing, confirm that you have the right to submit your changes under the project license.

## Local checks

```bash
npm ci
npm run lint
npm run build
```

Database-dependent behavior requires local Supabase and matching environment values; see the root README. The latest Netlify development branch also documents unit, database and browser tests, and the guest demo can run without AI keys. Use synthetic fixtures only.

## Pull requests

1. Create a focused branch and make one coherent change.
2. Explain what changed, why it matters and how you tested it.
3. Include screenshots for visible interface changes, with no private data.
4. Keep changes small, accessible and consistent with the existing architecture.
5. Do not add large frameworks, paid services or AI providers without discussing scope and cost.
6. Respect copyright, software licenses and user privacy.
7. Wait for maintainer review before considering a change accepted.

## Starter contributions with real project value

Pick one task that matches your skills; discuss the scope with the maintainer before starting. The game-related tasks should target the playable branch after its integration, not the current foundation.

| Task | Acceptance criteria |
| --- | --- |
| Reproduce a guest-demo bug | Steps, browser/device, expected vs actual behavior, and a regression test when feasible; no credentials or personal learner data. |
| Keyboard and touch accessibility | Verify the restaurant mission can be completed without a mouse on a desktop and with touch on a phone; fix a reproducible barrier and document the test. |
| Uzbek/English scenario localization | Review the A1/A2 dialogue and Uzbek hints for linguistic accuracy; submit a focused correction with an explanation. |
| Scenario portability | Propose a versioned format for objectives, dialogue and vocabulary that an independent project could consume; include a small example and validation test. |
| Offline/disabled-service behavior | Add regression tests showing the guest mission remains usable without AI credentials or a hosted database. |

Review the existing PR stack before starting, so contributions do not duplicate work. Contributions should solve actual problems; avoid spam, automated metric padding, self-controlled alternate accounts and fabricated engagement. Independent contributors choose their own work and authorship; maintainers review each contribution on merit.

## Security reports

Do not open a public issue that exposes a vulnerability, API key or personal data. Contact the maintainer privately through an appropriate GitHub profile contact channel, describing reproduction steps without publishing secrets.

## Community expectations

Communicate respectfully, assume good intent and focus discussions on technical and educational improvements. Maintainers may close off-topic or abusive contributions.
