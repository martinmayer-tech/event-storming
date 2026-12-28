# Verification Report - 0000185-agent-batch-polish

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it.
- The agent ran its own PostgreSQL 16 container on port 55485, so the database tests ran here too.
- The change adds no browser spec. The unit suites drive the real board scene, and CI runs every Playwright spec and the Performance gate.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: agent marks on the board | Vitest | verified | agent-badge.test.tsx, 5 cases |
| REQ-002: Show fits the batch | Vitest | verified | agent-batch-bar.test.tsx, 2 new cases |
| REQ-003: team tokens route | Vitest | verified | team-agent-tokens-api.test.ts, 2 new cases and the docs case |
| REQ-003 AC-3: the Share panel list | Vitest | verified | share-panel.test.tsx, 4 new cases |
| REQ-004: releaseClaim and the race | Vitest | verified | access.test.ts, 4 new cases, and team-agent-tokens-api.test.ts, 3 new cases on memory and PostgreSQL |
| Render on change and the perf gate | Review and CI | verified locally by review | The marks live in the badge key, so stickies off screen and unchanged stickies do no work. The CI Performance gate measures the change. |
