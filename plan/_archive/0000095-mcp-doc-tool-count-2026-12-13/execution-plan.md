# Execution Plan - MCP doc tool count

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000095-mcp-doc-tool-count
**Version:** 0.24.50
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-mcp-doc-tool-count.md](requirements/req-001-mcp-doc-tool-count.md) | Every stated tool count matches the tool list |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Count claims that differ from the tool list | 0 | Docs test |

## API Summary

No route or tool change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | Docs only | 0000095-mcp-doc-tool-count |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | agent-mcp | none | none |

## Component Interactions

```mermaid
flowchart LR
  Test[docs.test.ts] -->|reads| Docs[README and agent-mcp docs]
  Test -->|compares| List[tool list]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `5d6c583`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/agent-mcp/test/docs.test.ts` | 676fb02 | U1 |
| `docs/agent-mcp.md` | db5f991 | U1 |
| `README.md` | 23f361c | U1 |
| `src/agent-mcp/docs/scope.md` | 1fc9f0f | U1 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Count claims (agent-mcp, REQ-001)

- A docs test, then the README, setup page, and scope text.

### U2 - Living docs

- The manifest, coverage, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/agent-mcp/test/docs.test.ts`, `docs/agent-mcp.md`, `README.md`, `src/agent-mcp/docs/scope.md` | 1 | The only test unit | none |
| U2 | U1 | `src/agent-mcp/component.yml`, `src/agent-mcp/docs/test-coverage.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Every count claim uses the form "N tools". See A-001 in the risk register.
