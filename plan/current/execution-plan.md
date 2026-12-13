# Execution Plan - Email and subject code points

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000108-email-subject-code-points
**Version:** 0.24.63
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-email-subject-code-points.md](requirements/req-001-email-subject-code-points.md) | Email and subject limits count code points |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Correctness | Length checks that count a unit other than the spec's | 0 | Route, token, and browser tests |

## API Summary

No route change. Requests that got 400 for a long UTF-16 count now pass up to the code point limit.

## Data Model Summary

No schema change. The database checks already count code points.

## Component Interactions

```mermaid
flowchart LR
  Owner[Owner] -->|invite, remove| Api[sync-server sharing routes]
  Token[Access token] --> Verifier[sync-server token check]
  Token --> Web[canvas-web subjectFromToken]
  Api --> Store[(canvas_members)]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/api.test.ts:425` sends an email of 264 code points once lower-cased. It still fails. `api.test.ts:412` sends 256 ASCII letters. It still fails. | U1 |
| Behaviour change | `src/canvas-web/test/local-store.test.ts:145` expects 256 "é" to give null. It still does. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. U1 adds tests to `api.test.ts`, `auth.test.ts`, and `local-store.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `5c2db29`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/api.ts` | 3e51f5f | U1 |
| `src/sync-server/src/access.ts` | 5d6c583 | U1 |
| `src/sync-server/src/auth.ts` | 3b62df1 | U1 |
| `src/sync-server/test/api.test.ts` | 3e51f5f | U1 |
| `src/sync-server/test/auth.test.ts` | 3b62df1 | U1 |
| `src/sync-server/docs/test-coverage.md` | 657ca6f | U1 |
| `src/canvas-web/src/localStore.ts` | 12723c5 | U1 |
| `src/canvas-web/test/local-store.test.ts` | 12723c5 | U1 |
| `src/canvas-web/docs/test-coverage.md` | 12723c5 | U1 |
| `src/sync-server/docs/openapi.yaml` | 0dd8d23 | U2 |
| `src/sync-server/docs/data-contract.md` | 25acfe4 | U2 |
| `src/sync-server/docs/interface-contract.md` | 657ca6f | U2 |
| `src/sync-server/component.yml` | 657ca6f | U2 |
| `src/canvas-web/component.yml` | 12723c5 | U2 |
| `src/canvas-web/docs/interface-contract.md` | 12723c5 | U2 |
| `docs/api-index.md` | 657ca6f | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Count code points (sync-server and canvas-web, REQ-001)

- The route, token, and browser tests, the fixes, and the coverage counts.

### U2 - Living docs

- The spec, the contracts, the manifests, and the docs the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/api.ts`, `src/sync-server/src/access.ts`, `src/sync-server/src/auth.ts`, `src/sync-server/test/api.test.ts`, `src/sync-server/test/auth.test.ts`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/src/localStore.ts`, `src/canvas-web/test/local-store.test.ts`, `src/canvas-web/docs/test-coverage.md` | 1 | The only test unit | none |
| U2 | U1 | `src/sync-server/docs/openapi.yaml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/component.yml`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `docs/api-index.md`, `docs/agent-api.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No stored value exceeds the code point limit. See A-001 in the risk register.
