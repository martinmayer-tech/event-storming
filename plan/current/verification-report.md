# Verification Report - 0000198-export-snapshots

## Started

- Every Vitest suite, eslint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. `snapshot-store.test.ts` runs in CI only.
- Playwright from the e2e package ran `snapshots.spec.ts` and the screenshots in Chromium on ports 1240 and 5180, through an untracked copy of the screenshot config. The copy is gone.
- CI runs every Playwright suite on three browsers.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: snapshot model | Vitest | verified | board-model snapshots.test.ts |
| REQ-002: snapshot store | Vitest | verified locally for memory, pending CI for PostgreSQL | snapshots-api.test.ts and snapshot-store.test.ts |
| REQ-003: snapshot routes | Vitest | verified | snapshots-api.test.ts and canvas-api.test.ts |
| REQ-004: the app | Vitest, Playwright with axe-core, and screenshots | verified | snapshots.test.tsx, snapshots.spec.ts, and the goal20-b4 screenshots |
| REQ-005: MCP tools | Vitest | verified | snapshot-tools.test.ts, bin.test.ts, and docs.test.ts |
| REQ-006: docs and records | Docs checks | verified | docs-check, prose-check, coverage-counts.test.ts, and ADR-0210 |
| Playwright on three browsers | CI | pending CI | the e2e suites |
