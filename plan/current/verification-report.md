# Verification Report - 0000206-live-cursors-and-locks

## Started

- Every Vitest suite, eslint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- Playwright from the e2e package ran every spec in Chromium on ports 1240 and 5180. Two browser contexts signed in as alice and bob for `live-cursors.spec.ts` and the screenshots.
- `shared-changes.spec.ts` and `two-clients.spec.ts` pass after the fix for two tabs of one person.
- Some specs call port 1234 directly, so they can't pass on the temporary ports. These are `agents`, `agent-mcp`, `agent-tokens-batches`, `chat`, `discovery`, `offline`, and `presence-history`.
- `voice.spec.ts` and `tutorial.spec.ts` need the fake media flags, which the temporary config lacks. `sign-in-theme.spec.ts`, `account.spec.ts`, and `team.spec.ts` failed on the local Keycloak and account service. CI runs every Playwright suite on three browsers.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: awareness hook | Vitest | verified | live-awareness.test.ts in board-model and sync-server, and awareness-limits.test.ts |
| REQ-002: cursors | Vitest, Playwright, and screenshots | verified | live-cursors.test.ts, live-locks.test.tsx, live-cursors.spec.ts, and goal20-b3b-cursor.png |
| REQ-003: outlines and locks | Vitest, Playwright with axe-core, and screenshots | verified | live-locks.test.tsx, live-cursors.spec.ts, and the outline, drag, and list screenshots |
| REQ-004: agent refusal | Vitest | verified | live-awareness.test.ts in sync-server and sticky-lock-error.test.ts |
| REQ-005: docs and records | Docs checks | verified | docs-check, prose-check, coverage-counts.test.ts, and ADR-0209 |
| Playwright on three browsers | CI | pending CI | the e2e suites |
