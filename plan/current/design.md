# Design - 0000059-canvas-web-coverage-counts

## Feature
- Problem: four component coverage docs report totals that disagree with their own rows or with the suites.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000058)
- Feature ID: 0000059-canvas-web-coverage-counts
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.2, and the product 0.24.14.

## Product Layer
- User stories:
  - US-001: As a maintainer, I read coverage counts that match the suites, so I can trust the doc.
  - US-002: As a maintainer, I see a failing test when a coverage doc total drifts from its rows.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0064
- Integrations: none

## Architecture Layer
- Latency target: the guard test runs in under 1 s
- Availability target: not applicable
- Scalability target: the guard reads every `src/*/docs/test-coverage.md`
- Security: unchanged. The guard reads files only.
- Data privacy: unchanged
- Observability: the guard names the doc, the table, and both numbers on failure
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (the e2e Vitest suite)
- Components:
  - canvas-web, board-model, sync-server, e2e: correct the counts in each `docs/test-coverage.md`.
  - e2e: a new Vitest file, `repo/coverage-counts.test.ts`, checks three rules for every component doc.
    - Each table's file rows sum to its Total row.
    - Unit plus Integration equals the first Total.
    - Every test file on disk has a row.
- Dependency order: the guard test, then the doc fixes, then docs.
- Data ownership: none. No stored data changes. The guard reads other components' docs and never writes them.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- src/canvas-web/docs/
- src/board-model/docs/
- src/sync-server/docs/
- docs/

## Scope
- In: the four coverage docs, the guard test, the e2e Vitest include, and docs
- Out: the per-file counts, which no static check can confirm. The agent confirmed them by hand with the Vitest JSON reporter.
- Deferred: none

## Assumptions
- The sync-server split lists its unit cases in prose. Every other case counts as integration. Impact if wrong: the split moves, and the total stays right.

## Risks
- A doc table with a new shape escapes the guard: likelihood low, impact low. Mitigation: the guard fails when a doc holds no Total row it can read.

## Dependencies
- Upstream: ADR-0064
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - correct-counts | ravintio-implement | Docs change |
| REQ-002 - count-guard | ravintio-implement | New test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:18 AM UTC
