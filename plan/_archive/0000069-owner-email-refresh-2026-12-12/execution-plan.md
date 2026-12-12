# Execution Plan - Owner email refresh

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000069-owner-email-refresh
**Version:** 0.24.24
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-own-email-refused.md](requirements/req-001-own-email-refused.md) | A self-invite gets 409 |
| [req-002-member-email-refresh.md](requirements/req-002-member-email-refresh.md) | A member row takes the latest verified email |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Stored emails changed by an unverified token | 0 | Store test |
| NFR-002 | Performance | Writes per connect when the stored email matches | 0 | Store test reads the row unchanged |

## API Summary

No route shape change. The invite route gains a 409 case that `openapi.yaml` already lists.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | Share a canvas, or change a member's role | 0000069-owner-email-refresh |

## Data Model Summary

The update writes the existing `canvas_members.email` column. No schema change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Member | sync-server | `email` | Takes the latest verified email |

## Component Interactions

```mermaid
flowchart LR
  Connect[Yjs connect] -->|resolveRole| Store[Access store]
  Store -->|verified email differs| Row[Member row email]
  Invite[PUT invites] -->|caller email matches| Refuse[409 is-owner]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/api.test.ts` checks invite route answers | U1 |
| Behaviour change | `src/sync-server/test/access.test.ts` checks `resolveRole` and `listAccess` | U2 |
| Output change | `access-race.test.ts`, `canvas-api.test.ts`, `chat-api.test.ts`, and other setup calls to `resolveRole` connect with one email each. No change. | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The tests join the existing files. | U1, U2 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `2e1dc91`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/api.ts` | 2e1dc91 | U1 |
| `src/sync-server/test/api.test.ts` | 2e1dc91 | U1 |
| `src/sync-server/src/access.ts` | 2e1dc91 | U2 |
| `src/sync-server/test/access.test.ts` | 2e1dc91 | U2 |
| `src/sync-server/docs/openapi.yaml` | 2e1dc91 | U3 |
| `src/sync-server/component.yml` | 2e1dc91 | U3 |
| `src/sync-server/docs/interface-contract.md` | 2e1dc91 | U3 |
| `src/sync-server/docs/test-coverage.md` | 2e1dc91 | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Own email refused (sync-server, REQ-001)

- A route test, then the caller email check.

### U2 - Member email refresh (sync-server, REQ-002)

- Store tests on memory and PostgreSQL, then the refresh and the length guard.

### U3 - Living docs

- The manifest, contract, coverage, `openapi.yaml`, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/api.ts`, `src/sync-server/test/api.test.ts` | 1 | none | none |
| U2 | none | `src/sync-server/src/access.ts`, `src/sync-server/test/access.test.ts` | 1 | none | test database |
| U3 | U1, U2 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/openapi.yaml`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Keycloak keeps one verified email per account. See A-001 in the risk register.
