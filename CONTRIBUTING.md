# Contributing to LinguaWay

Thank you for your interest in making language practice more accessible. LinguaWay is in early development: the repository currently contains technical infrastructure and a starter UI, not a complete learning game.

## Before contributing

- Open an issue to discuss substantial changes before investing time in implementation.
- Follow the setup instructions in [README.md](README.md), using Node.js 24 and npm.
- Copy `.env.example` to `.env.local`, and **never commit real tokens, audio recordings, learner data, or credentials**.
- The repository does not yet include a confirmed open-source license. Until a license is explicitly added, do not assume broad permissions to reuse or redistribute its contents.

## Local checks

```bash
npm ci
npm run lint
npm run build
```

Database-dependent behavior requires local Supabase and matching environment values; see the root README.

## Pull requests

1. Create a focused branch and make one coherent change.
2. Explain what changed, why it matters and how you tested it.
3. Include screenshots for visible interface changes, with no private data.
4. Keep changes small, accessible and consistent with the existing architecture.
5. Do not add large frameworks, paid services or AI providers without discussing scope and cost.
6. Respect copyright, software licenses and user privacy.
7. Wait for maintainer review before considering a change accepted.

Good first contributions may include documentation improvements, accessibility fixes, test coverage and small UI improvements. Avoid spam pull requests or fabricated engagement metrics.

## Security reports

Do not open a public issue that exposes a vulnerability, API key or personal data. Contact the maintainer privately through an appropriate GitHub profile contact channel, describing reproduction steps without publishing secrets.

## Community expectations

Communicate respectfully, assume good intent and focus discussions on technical and educational improvements. Maintainers may close off-topic or abusive contributions.
