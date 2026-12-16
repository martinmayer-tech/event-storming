# Acceptance Evidence - 0000127-mcp-short-token-renewal

## Checks

| Check | Result |
|-------|--------|
| Library audit | No new library |
| Semantic coverage | REQ-001 AC-1 and AC-2 map to `src/agent-mcp/test/token-source.test.ts` |
| Lint | exit 0 |
| Typecheck | exit 0 |
| Tests | 1,182 passed, 0 failed. sync-server skipped 71 database tests, as at the baseline. |
| Archetype gates | none installed |
| Self-correction cycles | 0 |

The clean clone has no `node_modules`, so the suite ran in the working tree. CI runs the full suite on the PR.

## Security

No critical or high finding. 1 low finding, mitigated.

## Execution

- AC-1: verified. The review probe now counts 1 provider request for 5 calls, down from 6.
- AC-2: verified. A 300 s token renews at 60 s left.

## Docs edit pass

5 changed docs, 1 cycle, `prose-check.mjs` exit 0.
