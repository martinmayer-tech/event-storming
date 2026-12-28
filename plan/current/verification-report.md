# Verification Report - 0000191-mcp-feedback-fixes

## Started

- Every Vitest suite, lint, and the type checks of all five packages ran on the tree.
- The sync-server suite skipped its PostgreSQL and Keycloak cases, as no database ran. CI runs those cases.
- The agent ran no local Playwright or rehearsal, as another Docker stack holds port 1234. CI judges the browser specs, the perf gate, and the rehearsal.
- The agent did not check the dock and side panel layout in a real browser at each width. The lane uses fixed positions under the top bar and follows its height.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: batch model | Vitest | verified | agent-batch-v2.test.ts, 26 cases, and agent-batch.test.ts |
| REQ-002: batch route | Vitest | verified | sticky-batches-v2-api.test.ts, 4 cases |
| REQ-003: author names | Vitest | verified | author-names.test.tsx, authors-pins.test.tsx, and agent-names.test.ts |
| REQ-004: pivotal line and lane | Vitest | verified | pivotal-lane.test.tsx, 7 cases, and pivotal-events.test.tsx |
| REQ-005: MCP tools | Vitest | verified | batch-v2-tools, pivotal-tools, summary-links, team-token-error, and bundle7-path |
| REQ-006: agent batches | Vitest | verified | agent-notice.test.tsx and agent-batches-history.test.tsx |
| REQ-006 in the browser | Playwright in CI | pending CI | agent-tokens-batches.spec.ts |
| REQ-007: tidy layout | Vitest | verified | arrange.test.ts, arrange-api.test.ts, and tidy-up.test.tsx |
| REQ-007 in the browser | Playwright in CI | pending CI | tidy-up.spec.ts |
| REQ-008: token expiry and Share copy | Vitest | verified | token-expiry tests in canvas-web and sync-server, and share-copy.test.tsx |
| REQ-008 in the browser | Playwright in CI | pending CI | access.spec.ts |
| REQ-009: docs and ADR | Vitest and docs checks | verified | docs.test.ts, agent-doc-limits.test.ts, and ADR-0197 |
