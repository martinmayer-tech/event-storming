# Design - 0000038-storage-error-codes

## Feature
- Problem: a failed query in the tutorial progress store or the history page read leaves only `api-error` in the log, with no code. An operator can't tell a lost database from a bad query.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000037)
- Feature ID: 0000038-storage-error-codes
- Discovery: see `plan/current/discovery.md`
- Version: sync-server 0.18.1 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an operator, I see the storage code of each failed tutorial progress or history query, so that I can find the cause
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0023, ADR-0028, ADR-0045
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: the log line holds the canvas id and the pg code only. It never holds the message, the subject, or the record.
- Data privacy: unchanged
- Observability: one `storage-error` line per failed query, as the other stores log.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js / Vitest / GitHub Actions
- Build target: docker (the sync server runs in Docker Compose)
- Components:
  - sync-server: a new `storageError.ts` exports one `errorCode`. The access, agent token, and canvas stores use it in place of their copies.
  - sync-server: `createPostgresTutorialProgressStore` takes `log`. A failed `get` or `put` logs `storage-error` and throws.
  - sync-server: `createPostgresHistoryStore` takes `log`. A failed `page` logs `storage-error` and throws.
- Dependency order: the helper, the stores, then docs.
- Data ownership: sync-server owns both tables. No schema change.
- Deployment: unchanged
- API versioning: none. The routes still answer 500 `server-error`.

## Component Paths
- src/sync-server/
- docs/
- product.yml

## Scope
- In: storage-error logs for the two stores, the shared helper, and docs
- Out: the history recorder's `history-write-failed` line, which already holds a code
- Deferred: none

## Assumptions
- No caller needs the store factories without a logger. Impact if wrong: a test or tool must pass a no-op logger.

## Risks
- A log line leaks a record or a subject: likelihood low, impact medium. Mitigation: the line takes only the canvas id and the pg code, and a test checks its keys.

## Dependencies
- Upstream: rows 0000009 (history) and 0000032 (progress on the sync server)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - storage-error-logs | ravintio-implement | Store error logs and their tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 04:00 AM UTC
