# Execution Plan - REST access recheck

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000133-rest-access-recheck
**Version:** 0.24.85
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-rest-access-recheck.md](requirements/req-001-rest-access-recheck.md) | A REST write lands only if the caller still has access after the body arrives. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | REST write to a Yjs client | p95 below 200 ms | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/canvas-api.test.ts` keeps its answers | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/access-recheck.test.ts`, matched by the Vitest include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `6619273`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/canvasApi.ts` | 36ce852 | U1 |
| `src/sync-server/test/access-recheck.test.ts` | new | U1 |
| `src/sync-server/component.yml` | fb795a3 | U2 |
| `src/sync-server/docs/interface-contract.md` | 36ce852 | U2 |
| `src/sync-server/docs/test-coverage.md` | fb795a3 | U2 |
| `docs/agent-api.md` | fb795a3 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - REST access recheck (REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the component docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/canvasApi.ts`, `src/sync-server/test/access-recheck.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `docs/agent-api.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The second check costs at most three short store reads. See A-001 in the risk register.
