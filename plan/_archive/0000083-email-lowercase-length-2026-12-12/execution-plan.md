# Execution Plan - Email lowercase length

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000083-email-lowercase-length
**Version:** 0.24.38
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-email-lowercase-length.md](requirements/req-001-email-lowercase-length.md) | The server checks the email length after lower-casing |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Responses of 500 caused by an email length | 0 | Route and store tests on PostgreSQL |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | Invite an email | 0000083-email-lowercase-length |

## Data Model Summary

No schema change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Member and invite | sync-server | `email` | `char_length(email) <= 254` |

## Component Interactions

```mermaid
flowchart LR
  Owner[Owner] --> Route[PUT invite]
  Route -->|lower case over 254| Error[400 invalid-email]
  Route -->|within 254| Store[Access store]
  Person[Signed-in person] --> Verified[verifiedEmail]
  Verified -->|lower case over 254| None[No stored email]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/access.test.ts:165` checks an over-long email on both stores. It stays green. | U1 |
| Behaviour change | `src/sync-server/test/api.test.ts:392` checks bad invite emails. It stays green. | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `36dc56a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/api.ts` | 6e6a689 | U1 |
| `src/sync-server/src/access.ts` | 6e6a689 | U1 |
| `src/sync-server/test/api.test.ts` | 6e6a689 | U1 |
| `src/sync-server/test/access.test.ts` | 6e6a689 | U1 |
| `src/sync-server/component.yml` | 36dc56a | U2 |
| `src/sync-server/docs/interface-contract.md` | 36dc56a | U2 |
| `src/sync-server/docs/test-coverage.md` | 36dc56a | U2 |
| `src/sync-server/docs/openapi.yaml` | 36dc56a | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Lower case first (sync-server, REQ-001)

- A route test and a store test on both stores, then the two checks.

### U2 - Living docs

- The manifest, contract, coverage, OpenAPI text, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/api.ts`, `src/sync-server/src/access.ts`, `src/sync-server/test/api.test.ts`, `src/sync-server/test/access.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No real address grows past the limit. See A-001 in the risk register.
