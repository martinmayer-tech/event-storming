# Execution Plan - Size and rate limits for signed-in users

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000135-signed-in-user-limits
**Version:** 0.24.87
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-signed-in-user-limits.md](requirements/req-001-signed-in-user-limits.md) | Each limit stops abuse and stays far above the workshop targets. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | REST calls for each caller | at most 300 in 10 s | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/board-model/test/canvas-json.test.ts` keeps its import of 10,001 stickies | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/user-limits.test.ts`, matched by the Vitest include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6bd9dcf`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/index.ts` | 994b767 | U1 |
| `src/board-model/src/canvasJson.ts` | d52d0d4 | U1 |
| `src/sync-server/src/access.ts` | 807107f | U1 |
| `src/sync-server/src/api.ts` | 860aaa0 | U1 |
| `src/sync-server/src/canvasApi.ts` | f63533b | U1 |
| `src/sync-server/src/index.ts` | 6bd9dcf | U1 |
| `src/sync-server/src/updateCheck.ts` | de83ad8 | U1 |
| `src/canvas-web/src/CanvasPage.tsx` | 521b323 | U1 |
| `src/canvas-web/src/session.ts` | a2acf4a | U1 |
| `src/sync-server/test/user-limits.test.ts` | new | U1 |
| `src/sync-server/component.yml` | 6bd9dcf | U2 |
| `src/sync-server/docs/openapi.yaml` | 6244e3b | U2 |
| `docs/agent-api.md` | 6bd9dcf | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Size and rate limits for signed-in users (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/index.ts`, `src/board-model/src/canvasJson.ts`, `src/sync-server/src/access.ts`, `src/sync-server/src/api.ts`, `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/index.ts`, `src/sync-server/src/updateCheck.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/session.ts`, `src/sync-server/test/user-limits.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/openapi.yaml`, `docs/agent-api.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No real person owns 500 canvases. See A-001 in the risk register.
