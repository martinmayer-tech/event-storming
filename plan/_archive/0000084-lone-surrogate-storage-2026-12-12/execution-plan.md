# Execution Plan - Lone surrogate storage

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000084-lone-surrogate-storage
**Version:** 0.24.39
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-lone-surrogate-storage.md](requirements/req-001-lone-surrogate-storage.md) | Tutorial progress and agent token names refuse a lone surrogate |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Responses of 500 caused by a lone surrogate | 0 | Route tests and a PostgreSQL probe |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Save tutorial progress | 0000084-lone-surrogate-storage |
| POST | `/api/v1/canvases/{canvasId}/agent-tokens` | Issue an agent token | 0000084-lone-surrogate-storage |

## Data Model Summary

No schema change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial progress | sync-server | `record` jsonb | per person and canvas |
| Agent token | sync-server | `name` | per canvas |

## Component Interactions

```mermaid
flowchart LR
  Client[Client] --> Progress[PUT progress]
  Client --> Token[POST agent token]
  Progress -->|lone surrogate| Error[400 invalid-body]
  Token -->|lone surrogate| Error
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/tutorial-progress-api.test.ts:127` checks NUL bodies. It stays green. | U1 |
| Behaviour change | `src/sync-server/test/agent-tokens.test.ts:187` issues emoji names. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `3e51f5f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/tutorialProgress.ts` | dda1228 | U1 |
| `src/sync-server/src/agentTokens.ts` | 128bf4e | U1 |
| `src/sync-server/test/tutorial-progress-api.test.ts` | dda1228 | U1 |
| `src/sync-server/test/agent-tokens.test.ts` | 128bf4e | U1 |
| `src/sync-server/component.yml` | 3e51f5f | U2 |
| `src/sync-server/docs/interface-contract.md` | 3e51f5f | U2 |
| `src/sync-server/docs/test-coverage.md` | 3e51f5f | U2 |
| `src/sync-server/docs/openapi.yaml` | 3e51f5f | U2 |
| `docs/agent-api.md` | 3e51f5f | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Refuse lone surrogates (sync-server, REQ-001)

- A route test for progress and a store test for token names on both stores, then the two checks.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI text, agent guide, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/tutorialProgress.ts`, `src/sync-server/src/agentTokens.ts`, `src/sync-server/test/tutorial-progress-api.test.ts`, `src/sync-server/test/agent-tokens.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client sends a lone surrogate on purpose. See A-001 in the risk register.
