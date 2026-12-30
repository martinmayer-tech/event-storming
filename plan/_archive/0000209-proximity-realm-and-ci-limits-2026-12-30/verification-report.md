# Verification Report - 0000209-proximity-realm-and-ci-limits

## Started

- The Vitest suites of all five packages ran, with sync-server on a throwaway PostgreSQL.
- A throwaway Keycloak ran the server realm and `proximity-setup.sh`.
- CI runs every suite for the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: proximity realm and script | Vitest and a real Keycloak | verified | server.test.ts and the build log |
| REQ-002: CI time limits | Vitest | verified | ci-limits.test.ts and browser-projects.test.ts |
| REQ-003: proximity image cache | Vitest and CI | verified | ci-limits.test.ts and the second CI run |
| REQ-004: guide and records | prose-check and docs-check | verified | deploy/server/README.md and ADR-0213 |
