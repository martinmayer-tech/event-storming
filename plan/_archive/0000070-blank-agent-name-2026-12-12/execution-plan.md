# Execution Plan - Blank agent name

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000070-blank-agent-name
**Version:** 0.24.25
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-visible-agent-name.md](requirements/req-001-visible-agent-name.md) | An agent name needs a visible character |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Usability | New tokens with no visible name character | 0 | Store and route tests |
| NFR-002 | Usability | Refused names in Latin, CJK, Arabic, or emoji | 0 | Store test |

## API Summary

No route shape change. A blank name gets the existing 400 `invalid-body`.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| POST | `/api/v1/canvases/{canvasId}/agent-tokens` | Issue an agent token | 0000070-blank-agent-name |

## Data Model Summary

No stored data changes.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Agent token | sync-server | `name` | Needs a visible character on issue |

## Component Interactions

```mermaid
flowchart LR
  Panel[Share panel] -->|POST agent-tokens| Route[Token route]
  Route -->|checkInput| Store[Agent token store]
  Store -->|no visible character| Refuse[400 invalid-body]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/agent-tokens.test.ts` lists refused and accepted names | U1 |
| Behaviour change | `src/sync-server/test/agent-api.test.ts` checks `invalid-body` create bodies | U1 |
| Output change | `src/canvas-web/test` and `src/agent-mcp/test` name tokens with letters. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6e6a689`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/agentTokens.ts` | e235f3a | U1 |
| `src/sync-server/test/agent-tokens.test.ts` | b395882 | U1 |
| `src/sync-server/test/agent-api.test.ts` | b395882 | U1 |
| `src/sync-server/docs/openapi.yaml` | 6e6a689 | U2 |
| `src/sync-server/component.yml` | 6e6a689 | U2 |
| `src/sync-server/docs/interface-contract.md` | 6e6a689 | U2 |
| `src/sync-server/docs/test-coverage.md` | 6e6a689 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Visible agent name (sync-server, REQ-001)

- Store and route tests, then the visible-character check.

### U2 - Living docs

- The manifest, contract, coverage, `openapi.yaml`, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/agentTokens.ts`, `src/sync-server/test/agent-tokens.test.ts`, `src/sync-server/test/agent-api.test.ts` | 1 | The only code unit | test database |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No real agent name relies on invisible characters alone. See A-001 in the risk register.
