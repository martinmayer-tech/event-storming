# Verification Report - 0000183-mcp-board-building

## Started

- Every Vitest suite, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own PostgreSQL 16 container on port 55432, so the database tests ran here too.
- The agent ran its own sync server on port 1240 and the built pages on port 5180. A local Playwright config drove them, and it stays out of git.
- `agent-tokens-batches.spec.ts` failed 2 of 2 here. The first run failed because the page did not exist. The later run failed because the local Keycloak answers the team API with a directory error. CI judges it.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: agent batches and the timeline layout | Vitest | verified | agent-batch.test.ts, 14 cases |
| REQ-002: team tokens in the store | Vitest | verified | team-agent-tokens-store.test.ts, 21 cases on memory and PostgreSQL |
| REQ-003: team token routes, board creation, and sticky batches | Vitest | verified | team-agent-tokens-api.test.ts, 21 cases, and sticky-batches-api.test.ts, 10 cases |
| REQ-003 AC-2: revocation within 1 second | Vitest | verified | The timing cases measure both scopes, Yjs and event streams |
| REQ-004: MCP board tools | Vitest | verified | board-tools.test.ts, 20 cases |
| REQ-005: summary, prompts, and resources | Vitest | verified | summary.test.ts, 17 cases, and facilitation.test.ts, 9 cases |
| REQ-006: the review bar | Vitest | verified | agent-batch-bar.test.tsx, 12 cases |
| REQ-007: the Agent tokens page and the wording | Vitest | verified | agent-tokens-page.test.tsx and share-panel.test.tsx, 56 cases |
| REQ-008: browser spec | Playwright | CI judges | agent-tokens-batches.spec.ts, 2 cases |
| REQ-009: docs and records | Vitest and review | verified | docs.test.ts, 11 cases, ADR-0194, and the coverage guard |
| REQ-010: the bundle 5 path | Vitest | verified | bundle5-path.test.ts over stdio from another folder |
| Render on change and the perf gate | Review and CI | verified locally by review | The bar reads the sticky list the page already holds and draws no board badge. The CI Performance gate measures the change. |
