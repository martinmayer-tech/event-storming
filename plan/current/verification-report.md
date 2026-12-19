# Verification Report - 0000136-production-compose-split

## Started

- sync-server and PostgreSQL: started from the merged production files under a separate Compose project.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: No development service | Vitest and a running set-up | verified | `production-compose.test.ts`. The production services started with PostgreSQL and without Keycloak, and `/health` answered. |
| AC-2: Required settings | Vitest | verified | `production-compose.test.ts`, one case for each of the 9 settings |
| AC-3: No default secret | Vitest and a running set-up | verified | `production-compose.test.ts`. The running server refused the development origin with 403. |
