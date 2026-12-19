# Execution Plan - Event stream token outside the URL

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000141-event-stream-url-token
**Version:** 0.24.93
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-event-stream-url-token.md](requirements/req-001-event-stream-url-token.md) | The event stream ignores a token in the URL and offers browsers a header instead. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Routes that take a token from a URL | 0 | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/events.test.ts` and `src/sync-server/test/events-stop.test.ts` used `?token=` | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found | none |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `f5a7d1a`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/events.ts` | fb795a3 | U1 |
| `src/sync-server/test/events.test.ts` | 38a7e11 | U1 |
| `src/sync-server/test/events-stop.test.ts` | fb795a3 | U1 |
| `docs/agent-api.md` | 3afa8e4 | U2 |
| `src/sync-server/docs/openapi.yaml` | 3afa8e4 | U2 |
| `src/sync-server/docs/interface-contract.md` | 3afa8e4 | U2 |
| `src/sync-server/docs/risk.md` | 1c82e67 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Event stream token outside the URL (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/events.ts`, `src/sync-server/test/events.test.ts`, `src/sync-server/test/events-stop.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `docs/agent-api.md`, `src/sync-server/docs/openapi.yaml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/risk.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A client outside this repository that uses `?token=` can change to a header. See A-001 in the risk register.
