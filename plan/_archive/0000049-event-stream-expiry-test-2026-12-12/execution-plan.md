# Execution Plan - Event stream expiry test

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000049-event-stream-expiry-test
**Version:** 0.18.3
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-event-stream-expiry-test.md](requirements/req-001-event-stream-expiry-test.md) | The expiry test gives its token at least 1 s of life |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Token life when the stream opens | at least 1,000 ms | The late signing wait in the test |
| NFR-002 | Performance | Expiry test duration | under 5 s | Vitest timing |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000049-event-stream-expiry-test |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Wait[Wait to 900 ms] -->|sign 2 s token| Open[Open event stream]
  Open -->|snapshot| Expire[Token exp]
  Expire -->|4401 close| Assert[Test assertion]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/sync-server/test/events.test.ts:443` changes its token | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The test stays in `events.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `7ce7ed3`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/test/events.test.ts` | de83ad8 | U1 |
| `src/sync-server/docs/test-coverage.md` | 7ce7ed3 | U2 |
| `docs/decisions-index.md` | 7ce7ed3 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Late signing in the expiry test (sync-server tests, REQ-001)

- A late signing helper, shown RED with the old 1-second token, then GREEN with a 2-second token.

### U2 - Living docs

- The sync-server coverage and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/test/events.test.ts` | 1 | U2 describes U1 | none |
| U2 | U1 | `src/sync-server/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A stream opens within 1 s on a CI runner. See A-001 in the risk register.
