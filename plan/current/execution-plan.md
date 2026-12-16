# Execution Plan - MCP short token renewal

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000127-mcp-short-token-renewal
**Version:** 0.24.79
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-short-token-renewal.md](requirements/req-001-mcp-short-token-renewal.md) | A short token renews at half its lifetime |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Load | Renewals per token lifetime | at most 2 | Unit test |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Tool[MCP tool call] --> Source[token source]
  Source -->|lead reached| Provider[token endpoint]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/agent-mcp/test/token-source.test.ts` uses tokens of 300 s or more, so the 60 s lead holds | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `9adbbdb`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/src/tokenSource.ts` | adde874 | U1 |
| `src/agent-mcp/test/token-source.test.ts` | adde874 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | 9adbbdb | U2 |
| `src/agent-mcp/component.yml` | 9adbbdb | U2 |
| `docs/agent-mcp.md` | 9adbbdb | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Renewal lead (agent-mcp, REQ-001)

- The tests, then the lifetime and lead in `tokenSource.ts`.

### U2 - Living docs

- The MCP doc, the manifest, and the coverage doc.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/src/tokenSource.ts`, `src/agent-mcp/test/token-source.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `docs/agent-mcp.md`, `src/agent-mcp/component.yml`, `src/agent-mcp/docs/test-coverage.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A provider lifetime is positive. See A-001 in the risk register.
