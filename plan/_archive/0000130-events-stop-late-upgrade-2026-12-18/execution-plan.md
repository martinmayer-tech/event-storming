# Execution Plan - Events stop with a late upgrade

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000130-events-stop-late-upgrade
**Version:** 0.24.82
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-events-stop-late-upgrade.md](requirements/req-001-events-stop-late-upgrade.md) | The server refuses an event stream admitted during stop, and the stop ends. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Availability | Stop time with a late admission | 2 s or less | Vitest |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Upgrade --> Admit[admit await]
  Admit -->|stopped| Destroy[destroy socket]
  Admit -->|running| Open[open stream]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/events.test.ts` stop test keeps its 1001 close | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/events-stop.test.ts`, matched by the Vitest default include | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `ce831e5`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/events.ts` | 38a7e11 | U1 |
| `src/sync-server/test/events-stop.test.ts` | new | U1 |
| `src/sync-server/component.yml` | 36ce852 | U2 |
| `src/sync-server/docs/test-coverage.md` | 36ce852 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Events stop with a late upgrade (sync-server, REQ-001)

- The test, then the fix.

### U2 - Living docs

- The manifest, the coverage doc, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/events.ts`, `src/sync-server/test/events-stop.test.ts` | 1 | The only code unit | none |
| U2 | U1 | `src/sync-server/component.yml`, `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- `ws` refuses upgrades once `server.close()` runs. See A-001 in the risk register.
