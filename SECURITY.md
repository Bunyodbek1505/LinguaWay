# Security and privacy

LinguaWay is an early-stage learning prototype. The guest demo works without credentials or persisted learner progress. Hosted AI, Telegram and voice services are disabled by default.

- Report suspected vulnerabilities privately to the repository maintainer using the contact information on their GitHub profile. If private vulnerability reporting is enabled, use the repository Security tab. Do not publish secrets, personal information, exploit payloads or learner data.
- Include the affected revision, a concise description, impact, and safe reproduction steps using synthetic accounts and data.
- Do not commit API keys, credentials, Telegram initData, real learner records or recordings. If a secret is exposed, revoke and rotate it rather than relying only on deletion.
- Do not enable live services until staged auth, rate limiting, RLS, consent, retention and cost controls have been reviewed. See the [staging checklist](docs/STAGING_RELEASE_CHECKLIST.md).
