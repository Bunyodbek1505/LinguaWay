# LinguaWay — repository and application readiness

Reviewed: 2026-12-27

## Status

| Area | Result |
|---|---|
| Repository | Public; default branch is main |
| Account history | Public repository history from 2022; recent LinguaWay activity in December 2026 |
| Demo | Working Netlify browser demo: three restaurant objectives completed, +30 demo XP |
| Latest development | PRs #2–#5 form an unmerged stack: game, gated backend, pilot testing, Netlify adapter |
| Tests | [GitHub Actions run 21](https://github.com/Bunyodbek1505/LinguaWay/actions/runs/51901139277): install, unit, DB, lint, build and browser E2E passed on the Netlify branch |
| Hosted live backend | Not established; Telegram, hosted Supabase, paid AI/voice remain gated |
| License | Owner-approved MIT license added on documentation PR #1; not yet on main or Netlify branch; third-party provenance audit remains |
| Ecosystem reach | No qualifying dependency/adoption or external contribution threshold verified |
| Application | Intended-use draft updated; qualifications not yet verified; not submitted |

## Read-only source and history review

A targeted scan of the 14 reachable commits and 140 unique text blob/path pairs on December 27 found no common secret-pattern matches or sensitive credential filenames. This is a limited scan, not a security guarantee. Third-party dependency license metadata and tracked images/SVGs need a provenance/notice review before an OSS release; the owner has approved MIT for the original software, but third-party provenance is not yet verified. The license and scope notice are included on PR #1, pending review and merge.

## Next release steps

1. MIT has been selected for original software. Confirm rights to assets and third-party dependency redistribution, and retain applicable notices before release. Review Git history for secrets and avoid publishing any student information.
2. Review and test the stacked changes (#2 → #3 → #4 → #5); resolve CI/deployment failures, verify a clean guest build and preserve the existing public demo. The main branch remains unchanged pending owner approval.
3. Add a concise public project overview, exact demo URL, setup/test instructions, and contributor guidance; keep scripted demo and gated services clearly distinguished.
4. Once a stable, rights-cleared revision is approved, release it with honest notes. Focus on reusable scenario/data definitions, deterministic tests and external developers/educators who actually reuse them; gather genuine evidence, not artificial metrics.
5. Reassess Anthropic's general requirements and qualifying track against the applicant's entire OSS history; don't equate new docs, a license or PRs in one's own repo with a qualifying contribution record.
6. If qualification is established and no application is already pending, use [the application draft](CLAUDE_OSS_APPLICATION.md) and review the current terms. Avoid duplicate submissions.

## Evidence

- [GitHub](https://github.com/Bunyodbek1505/LinguaWay)
- [Public demo](https://jade-zabaione-eaf2e5.netlify.app/)
- [Netlify hosting PR #5](https://github.com/Bunyodbek1505/LinguaWay/pull/5)
- [Anthropic program terms](https://www.anthropic.com/claude-for-oss-terms)

This is a real readiness assessment, not a claim of award eligibility or production completion. No code deployment or public visibility change is proposed by this document.
