# Execution Plan - Chat spec position race

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000051-chat-spec-position-race
**Version:** 0.24.1
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-chat-spec-position-race.md](requirements/req-001-chat-spec-position-race.md) | The proximity specs pan only after the scene starts |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Proximity spec runs that pass | 5 of 5 in a row for each spec | Playwright `--repeat-each 5` |
| NFR-002 | Performance | Spec duration | under the 60 s test timeout | Playwright timing |

## API Summary

No route change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No route change | 0000051-chat-spec-position-race |

## Data Model Summary

No data change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| none | none | none | none |

## Component Interactions

```mermaid
flowchart LR
  Open[Sign in] -->|Add sticky shows| Ready[Reset view turns on]
  Ready -->|6 pan keys| Far[Carol 1,200 units away]
  Far -->|chat and voice checks| Assert[Spec assertions]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `src/e2e/tests/chat.spec.ts:69` and `src/e2e/tests/voice.spec.ts` change `open` | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | none found. The change stays in the two specs. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `1b0ea85`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/tests/chat.spec.ts` | 676fb02 | U1 |
| `src/e2e/tests/voice.spec.ts` | b6fa8f4 | U1 |
| `src/e2e/docs/test-coverage.md` | fd63568 | U2 |
| `src/e2e/docs/quirks.md` | b6044e3 | U2 |
| `docs/decisions-index.md` | 1b0ea85 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Scene start wait in the proximity specs (e2e tests, REQ-001)

- RED: a scratch probe presses the pan keys before the scene starts and finds Carol still near.
- GREEN: `open` waits for **Reset view**, and the specs pass on repeat.

### U2 - Living docs

- The e2e coverage and quirks docs, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/tests/chat.spec.ts`, `src/e2e/tests/voice.spec.ts` | 1 | U2 describes U1 | ports 1234 and 5173 |
| U2 | U1 | `src/e2e/docs/test-coverage.md`, `src/e2e/docs/quirks.md`, `docs/decisions-index.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- **Reset view** turns on in the render that sets the scene controls. See A-001 in the risk register.
