# Execution Plan - MCP import doc example

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000109-mcp-import-doc-example
**Version:** 0.24.64
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-import-doc-example.md](requirements/req-001-mcp-import-doc-example.md) | The MCP guide import example imports |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | MCP guide import examples that the parser refuses | 0 | Doc guard |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Parser[board-model parseCanvasJson] --> Guard[MCP doc guard]
  Guide[docs/agent-mcp.md] --> Guard
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds a test to `src/agent-mcp/test/docs.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `807107f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/test/docs.test.ts` | 6d1c357 | U1 |
| `docs/agent-mcp.md` | 5c2db29 | U1 |
| `src/agent-mcp/docs/test-coverage.md` | 5c2db29 | U1 |
| `src/agent-mcp/component.yml` | 5c2db29 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Guard and fix the import example (agent-mcp, REQ-001)

- The guard test, the guide fix, and the coverage count.

### U2 - Living docs

- The manifest and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/test/docs.test.ts`, `docs/agent-mcp.md`, `src/agent-mcp/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The other tool examples in the guide pass their schemas. See A-001 in the risk register.
