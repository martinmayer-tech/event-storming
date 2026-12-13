# Execution Plan - Agent name email refused

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000114-agent-name-email-refused
**Version:** 0.24.69
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-agent-name-email-refused.md](requirements/req-001-agent-name-email-refused.md) | No answer shows an agent name that holds `@` |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Privacy | Answers that show an agent name holding `@` | 0 | Server tests |

## API Summary

No route change. `POST /agent-tokens` answers 400 `invalid-body` for a name that holds `@`.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Owner[Owner] -->|issue| Check[checkInput]
  Check -->|name holds @| Refuse[400 invalid-body]
  Agent[Agent token] --> Resolver[caller resolver]
  Resolver -->|stored name holds @| Fallback[Agent plus id prefix]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found. No test names an agent token with `@`. | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds tests to `src/sync-server/test/agent-tokens.test.ts` and `src/sync-server/test/agent-api.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `08dcaec`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/agentTokens.ts` | 9b68c04 | U1 |
| `src/sync-server/src/api.ts` | 807107f | U1 |
| `src/sync-server/test/agent-tokens.test.ts` | 9b68c04 | U1 |
| `src/sync-server/test/agent-api.test.ts` | 128bf4e | U1 |
| `src/sync-server/docs/test-coverage.md` | 08dcaec | U1 |
| `src/sync-server/docs/interface-contract.md` | 5d1f47a | U2 |
| `src/sync-server/docs/openapi.yaml` | 807107f | U2 |
| `src/sync-server/component.yml` | 5d1f47a | U2 |
| `docs/agent-api.md` | 807107f | U2 |
| `docs/api-index.md` | 5d1f47a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse and hide email names (sync-server, REQ-001)

- The store and API tests, the issue check, the resolver fallback, and the coverage count.

### U2 - Living docs

- The contract, the OpenAPI spec, the manifest, the agent API guide, the API index, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/agentTokens.ts`, `src/sync-server/src/api.ts`, `src/sync-server/test/agent-tokens.test.ts`, `src/sync-server/test/agent-api.test.ts`, `src/sync-server/docs/test-coverage.md` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/component.yml`, `docs/agent-api.md`, `docs/api-index.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client names agent tokens with `@` on purpose. See A-001 in the risk register.
