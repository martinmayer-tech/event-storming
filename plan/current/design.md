# Design - 0000226-sre-safe-ops

## Feature
- Problem: the operator updates the server by hand with no way back. No tested rebuild exists, and backups run once a day.
- Adoption mode: standard-iterative (signal: source in `src/` beside `plan/_archive/`)
- Track: full
- Feature ID: 0000226-sre-safe-ops
- Version: e2e 0.55.0 to 0.56.0. The product version follows `max-component-version`.
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As the operator, I want an update that rolls back on a failed check, so that a bad release never leaves the server down.
  - US-002: As the operator, I want a lost server rebuilt from its settings and newest backup within 60 minutes, so that people edit again soon.
  - US-003: As a facilitator, I want the server to back up every hour, so that a fault loses at most an hour of my board.
- Acceptance criteria confirmed: 12, in `plan/current/requirements/`
- Constraints: the proximity service updates first from its own guide, and a rollback never moves it. Nothing can reach the live server, so every check runs locally or in CI.
- Integrations: the proximity contract check (ADR-0220), the Azure copies (ADR-0167)

## Architecture Layer
- Latency target: not constrained
- Availability target: a rebuild within 60 minutes. The scripted part finishes within 20 minutes from cold images in CI.
- Data-loss target: at most 1 hour of board changes, and at most 75 minutes after a disk loss
- Scalability target: the drill runs on every backup, and its time grows with the size of the databases
- Security: no new secret. Scripts never print a setting. The rehearsal uses test values only.
- Data privacy: backups hold names, email addresses, and boards, as before. Retention keeps 48 hourly and 14 daily backups on the server.
- Observability: each script names the failed step and ends with a distinct code. The heartbeat stops when the newest backup is over two hours old.
- Cost boundary: Azure stores 24 times more copies, each for 30 days

## Engineering Layer
- Stack: POSIX shell scripts in `deploy/server`, Docker Compose, Vitest unit tests with stand-ins, and a Playwright rehearsal in CI
- Components: `e2e` owns `deploy/` and the rehearsals
- Data ownership: the backups belong to the `backup` service of the server. No schema change.
- Deployment: the human runs `update.sh` on the live server. CI job "Update and rebuild rehearsal" proves both scripts.
- API versioning: not applicable

## Component Paths
- deploy/
- src/e2e/
- .github/workflows/
- package.json
- docs/
- plan/north-star.md
- README.md

## Scope
- In: `update.sh`, `rebuild.sh`, hourly backups with tiered retention, and the `offsite.sh` age limit and `check` round.
- In: the guides, the unit tests, a rehearsal spec, its CI job, and the north-star limit.
- Out: changes to the proximity service, and any schema change.
- Deferred: nothing

## Assumptions
- An old version starts on a newer schema - impact if wrong: none, because a schema change makes the rollback restore the backup.
- GitHub runners build the images from cold within 20 minutes - impact if wrong: the CI target moves, and the ADR records the measured time.

## Risks
- A rollback after people edited on the new version loses those edits when the schema changed. Likelihood low, impact medium. The window is the minutes of the update.
- Hourly drills on a large database take long. Likelihood low, impact low. The monitor alerts when the newest backup is over two hours old.
- The rehearsal job adds CI time. Likelihood high, impact low. It runs beside the other jobs.

## Dependencies
- Upstream: none
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - update-rollback | ravintio-implement | shell script with stand-in tests and a rehearsal |
| REQ-002 - timed-rebuild | ravintio-implement | shell script, rehearsal, and a CI job |
| REQ-003 - hourly-backups | ravintio-implement | change to two scripts and their tests |

## Repo Instructions
None

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 31 Dec 2026 @ 09:25 AM UTC
