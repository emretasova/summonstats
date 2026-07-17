# Repository instructions

These instructions apply to every person or automated agent working in this repository.

## Current phase

- The repository is documentation-only until the owner explicitly approves application implementation.
- Do not initialize frameworks, add package manifests, install dependencies, create placeholder application code, or add CI workflows during the documentation phase.
- Preserve existing user assets and unrelated changes. `graphics/logo.png` is user-provided and has not yet passed IP review.

## Sources and Riot compliance

- Official Riot documentation and policy are the primary source of truth.
- Never invent an endpoint, response field, rate limit, policy allowance, or data capability.
- Every Riot-dependent claim in planning documents must include an official URL, verification date, classification, and revalidation trigger.
- Revalidate Riot policy, endpoint references, routing, Data Dragon, production-key rules, and Riot Sign On immediately before implementing or releasing the affected feature.
- Production code must never fall back to fixtures. Fixtures are permitted only in tests, isolated component work, or a visibly labeled demo mode.
- Never place a Riot API key, RSO secret, database credential, or AI key in source control, browser bundles, logs, or the companion binary.

## Product invariants

- PUUID is the internal Riot identity anchor; public interfaces use opaque SummonStats IDs.
- Player lookup requires platform plus Riot ID until Riot officially supports League active-shard discovery.
- MVP ingestion is Ranked Solo/Duo queue `420` only.
- Specialist Score measures observable champion specialization, never MMR, Elo, server strength, or general skill.
- AI explains validated structured findings; it does not calculate facts, scores, timestamps, or recommendations from raw match payloads.
- Live features must not reveal hidden information, track enemy cooldowns or unseen positions, automate input, or dictate decisions.
- Current Riot ID may be retained; historical Riot IDs must not become a public directory.

## Engineering expectations after approval

- Use pnpm and Turborepo with strict TypeScript.
- Keep web, API, worker, and companion boundaries described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- Define APIs schema-first and generate clients/types from the OpenAPI contract.
- Make jobs idempotent, deduplicated, rate-budgeted, observable, and safe to replay.
- Version normalized schemas, analysis rules, recommendation methods, and scores.
- Add or update tests with every behavioral change.
- Update [PLANS.md](PLANS.md), [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md), and [docs/DECISIONS.md](docs/DECISIONS.md) as work progresses.

## Required validation

Use the milestone-specific commands in [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md). Before handoff, always inspect:

```powershell
git status --short
git diff --check
```

Never report a milestone complete when required tests, policy gates, credentials, or external approvals remain unresolved.
