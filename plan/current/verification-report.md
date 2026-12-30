# Verification Report - 0000205-formats-that-guide

## Started

- Every Vitest suite, eslint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- `workshop-api.test.ts` ticks a guide step as the owner and reads `guideDone` from the workshop route.
- Playwright from the e2e package ran `format-guide.spec.ts` and ten nearby specs in Chromium, on ports 1240 and 5180. CI runs every Playwright suite on three browsers.
- The voice step case of `tutorial.spec.ts` failed locally on this branch and on main alike, so the change did not cause it.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: format guides | Vitest | verified | format-guide.test.ts in board-model and workshop-api.test.ts |
| REQ-002: guide panel | Vitest, Playwright with axe-core, and screenshots | verified | format-guide.test.tsx, format-guide.spec.ts, and the app screenshots |
| REQ-003: agents follow the format | Vitest | verified | format-guide.test.ts in agent-mcp, facilitation.test.ts, and summary.test.ts |
| REQ-004: docs and records | Docs checks | verified | docs-check, prose-check, coverage-counts.test.ts, and ADR-0207 |
| Playwright on three browsers | CI | pending CI | the e2e suites |
