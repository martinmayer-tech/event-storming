# Execution Plan - MCP token endpoint check

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000140-mcp-token-endpoint-check
**Version:** 0.24.92
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-token-endpoint-check.md](requirements/req-001-mcp-token-endpoint-check.md) | The process sends the refresh token to an `https` or loopback address only, and follows no redirect. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Refresh tokens sent to an unprotected address | 0 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | `token-renewal-failed` gains an optional field, and `token-source.test.ts` matches by part | U1 |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `2141b19`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tokenSource.ts` | 19e3a6b | U1 |
| `src/agent-mcp/src/config.ts` | af02ca5 | U1 |
| `src/agent-mcp/test/token-source.test.ts` | 19e3a6b | U1 |
| `docs/agent-mcp.md` | 8203d68 | U2 |
| `src/agent-mcp/docs/interface-contract.md` | 9adbbdb | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - MCP token endpoint check (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tokenSource.ts`, `src/agent-mcp/src/config.ts`, `src/agent-mcp/test/token-source.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `docs/agent-mcp.md`, `src/agent-mcp/docs/interface-contract.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No provider needs a redirect for its discovery document or its token endpoint. See A-001 in the risk register.
