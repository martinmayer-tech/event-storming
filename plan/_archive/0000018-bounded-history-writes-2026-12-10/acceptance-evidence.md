---
title: "Acceptance Evidence - 0000018-bounded-history-writes"
summary: "Checks, security, and execution results that support acceptance."
---
# Acceptance Evidence - 0000018-bounded-history-writes

**Decision:** accepted by the agent. All three criteria pass. The security review holds no critical or high finding.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. No dependency changed. |
| Semantic coverage | pass. Each criterion maps to a test below. |
| Lint | pass |
| Typecheck | pass |
| Tests | pass. The clean clone with PostgreSQL passed 838 and skipped 1. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline held none. |

The run took 0 rework cycles. In P2, one full suite run failed one existing `agent-mcp` long poll test at 299.87 ms against 300 ms. Reruns passed 2 of 3. Backlog 0000020 and roadmap row 17 carry the fix.

## Coverage

| Criterion | Test |
|-----------|------|
| AC-1 | `src/sync-server/test/history-bounded.test.ts:109`, `:130`, and `:154` |
| AC-2 | `src/sync-server/test/history-bounded.test.ts:185` and `:204` |
| AC-3 | `src/sync-server/test/history-store.test.ts:100` |

## Security

- Overall risk: low. The change mitigates 0000009 finding S-003. The review lists three low findings and one informational finding, none open. See `plan/current/security-report.md`.

## Execution

- With the history table locked, one add and 300 drag frames gave one row with the last text.
- 1,100 more adds kept the queue at 1,000 writes. The recorder dropped 102 and logged `history-dropped` twice.
- A database test showed counts of 10,000, then 9,901, then 10,000. A new store trimmed on its first insert.

## Docs edit pass

- Eleven docs changed. A subagent fixed 6 lines in 5 docs over 1 cycle. The agent then aligned one term in 2 docs. `prose-check.mjs` exited 0.
