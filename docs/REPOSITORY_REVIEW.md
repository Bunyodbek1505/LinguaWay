# LinguaWay — open-source release readiness

Reviewed: 2026-12-27

## Status

| Area | Result |
|---|---|
| Repository | Public; this integrated release candidate combines the prior implementation and documentation branches |
| Demo | Public Netlify demo checked December 26: three restaurant objectives, +30 guest XP; currently deployed revision may differ |
| Implementation | Town/restaurant engine, gated learning services, pilot safeguards and Netlify adapter from PRs #2–#5 |
| License | Owner-approved MIT for original software/documentation; runtime dependency notices included; unused starter graphics removed |
| Guest conversation | Simple negations and ambiguous choices no longer advance goals; tested against normal pasta/water/bill completion |
| Local checks | Clean npm install, 13 Node tests, four database migrations and two SQL assertion scripts, lint/typecheck and build passed; npm audit reported zero known vulnerabilities |
| Browser | 3/3 Playwright tests passed on the integrated local build: desktop guest refusals and completion, mobile touch, synthetic-service live UI |
| Hosted live backend | Not established; Telegram, hosted Supabase and paid AI/voice remain gated |
| Ecosystem reach | No qualifying dependency/adoption or external contribution threshold verified |
| Claude application | English intended-use draft prepared; eligibility not established, no new application submitted |

## Source and dependency review

A targeted scan of 14 reachable commits and 140 unique text blob/path pairs on December 27 found no common secret-pattern matches or sensitive credential filenames. A fresh scan of the integrated tracked text files also found no common credential patterns. Neither is a comprehensive security audit. No secrets or real learner data were added.

The integrated revision removes unused Vite/React starter images and icons from the release tree, replaces the favicon with an original SVG, preserves original code licensing, and includes the pinned production dependency notices at [third-party-notices.txt](../linguaway_front/public/third-party-notices.txt). All dependencies retain their own licenses; dev tool notices are in their upstream distributions. The installed tr46 0.0.3 archive and its upstream 0.0.3 Git tag both identify MIT in the package metadata, but lack a separate notice file. This limitation is documented rather than inventing a copyright notice. The historical Git revision is not rewritten or relicensed.

## Next steps

- Maintain a reproducible guest-only release; use genuine developer and educator feedback to improve the scenarios. Contribution guidance and issue templates are in this repository.
- Hosted live services require a separately approved staging setup, security and cost review, real-device Telegram testing, and provider validation. No paid service or migration has been activated for this release candidate.
- Anthropic qualification depends on genuine open-source ecosystem impact or other published criteria, not the demo alone. Recheck official terms and the status of any existing application before sending another; no artificial contributions, duplicate submissions or unsupported claims.

## Evidence

- [GitHub](https://github.com/Bunyodbek1505/LinguaWay)
- [Public demo](https://jade-zabaione-eaf2e5.netlify.app/)
- [Prior Netlify PR #5 CI](https://github.com/Bunyodbek1505/LinguaWay/actions/runs/51901139277)
- [Application draft](CLAUDE_OSS_APPLICATION.md)
- [Anthropic program terms](https://www.anthropic.com/claude-for-oss-terms)
