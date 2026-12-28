# Verification Report - 0000193-pivotal-events-and-formats

## Started

- Every Vitest suite, lint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- The agent ran no local Playwright or rehearsal, as another Docker stack may hold the ports. CI judges the browser specs, the perf gate, and the rehearsal.
- The agent did not look at the lane in a real browser. jsdom tests and the board-objects spec check its place and band.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: format model | Vitest | verified | formats-pivotal.test.ts, phases.test.ts, and sticky-note.test.ts |
| REQ-002: no pivotal label | Vitest | verified | formats-pivotal.test.ts and agent-batch-v2.test.ts |
| REQ-003: format routes | Vitest | verified | format-api.test.ts, canvas-api.test.ts, and team-agent-tokens-api.test.ts |
| REQ-004: MCP tools | Vitest | verified | phase-tools, pivotal-tools, summary-links, facilitation, and docs tests |
| REQ-005: format UI | Vitest | verified | format-select.test.tsx, canvas-home.test.tsx, and tutorial.test.ts |
| REQ-005 in the browser | Playwright in CI | pending CI | phases-notes.spec.ts, tutorial.spec.ts, and a11y.spec.ts |
| REQ-006: Pivotal events lane | Vitest | verified | pivotal-lane.test.tsx, 16 cases |
| REQ-006 in the browser | Playwright in CI | pending CI | board-objects.spec.ts |
| REQ-007: docs and ADR | Docs checks | verified | docs-check, prose-check, agent-doc-limits.test.ts, and ADR-0198 |
