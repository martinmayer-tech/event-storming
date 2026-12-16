# Design - 0000124-canvas-load-test

## Feature
- Problem: no test shows how one canvas behaves with many people and agents editing at once.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000126)
- Feature ID: 0000124-canvas-load-test
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.10. The product 0.24.77.

## Product Layer
- User stories:
  - US-001: As a maintainer, I run one command and read how a busy canvas performs and whether it converges.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0010, ADR-0018, ADR-0019, ADR-0021
- Integrations: the sync server WebSocket, the agent REST API, and the delay proxy

## Architecture Layer
- Latency target: the report holds the p95 of person and agent edits against the 200 ms target
- Availability target: unchanged
- Scalability target: 50 people and 10 agents by default
- Security: the load test runs against a local memory server with test users only
- Data privacy: unchanged
- Observability: JSON and Markdown reports in `src/e2e/perf-report/`
- Cost boundary: an on-demand command, not a CI gate

## Engineering Layer
- Stack: TypeScript / Node.js / Hocuspocus provider / Playwright runner / Vitest
- Build target: node (e2e)
- Components:
  - e2e: `perf/load.ts` connects people as Hocuspocus providers through the delay proxy. The owner issues agent tokens, and agents write over REST.
  - Each round, every actor adds a sticky. The run then moves, edits, and deletes stickies from both sides at once.
  - The run waits until every client and `GET /stickies` list the same stickies, and records the time.
  - `pnpm perf:load` starts a memory sync server and writes the report. `LOAD_PEOPLE`, `LOAD_AGENTS`, and `LOAD_ROUNDS` change the size.
  - docs: the README, the e2e docs, and the living docs describe the command.
- Dependency order: the unit tests, then the module, then the runner, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- docs/
- README.md

## Scope
- In: the load module, its unit tests, the runner command, the report, and the docs
- Out: a CI gate. The CI scale gate stays at 20 clients.
- Out: browser rendering under load. The Performance gate covers frame time.
- Deferred: none

## Assumptions
- One test user can hold many sessions. Impact if wrong: the run needs more test users.

## Risks
- The load runner's own CPU skews latency: likelihood medium, impact medium. Mitigation: the report states the host and the client count.

## Dependencies
- Upstream: ADR-0010, ADR-0018, ADR-0019, ADR-0021
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - canvas-load-test | ravintio-implement | load module with unit tests and a runner |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 16 Dec 2026 @ 12:49 AM UTC
