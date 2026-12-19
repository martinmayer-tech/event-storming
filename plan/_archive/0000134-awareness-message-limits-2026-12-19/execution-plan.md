# Execution Plan - Awareness message limits

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000134-awareness-message-limits
**Version:** 0.24.86
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-awareness-message-limits.md](requirements/req-001-awareness-message-limits.md) | The server relays only the small heartbeat state, at a limited rate per connection. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Awareness updates relayed for each connection | at most 20 in 10 s | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/canvas-web/test/sync-link.test.ts` keeps its echo test | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/awareness-limits.test.ts`, matched by the Vitest include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `f63533b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/awarenessFilter.ts` | new | U1 |
| `src/sync-server/src/index.ts` | 5d1f47a | U1 |
| `src/sync-server/test/awareness-limits.test.ts` | new | U1 |
| `src/sync-server/component.yml` | f63533b | U2 |
| `src/sync-server/docs/interface-contract.md` | f63533b | U2 |
| `src/sync-server/docs/test-coverage.md` | f63533b | U2 |
| `src/sync-server/docs/quirks.md` | f4f1bef | U2 |
| `docs/agent-api.md` | f63533b | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Awareness message limits (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/awarenessFilter.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/awareness-limits.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/sync-server/docs/quirks.md`, `docs/agent-api.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No client needs an awareness field other than `heartbeat`. See A-001 in the risk register.
