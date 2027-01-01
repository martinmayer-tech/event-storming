# Execution Plan - Two fingers move and zoom the board on a phone

**Feature:** 0000230-touch-pan
**Version:** 0.64.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | none |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-two-finger-gesture.md](requirements/req-001-two-finger-gesture.md) | Two fingers pan and zoom the board and cancel the first finger's action |
| [req-002-one-finger-unchanged.md](requirements/req-002-one-finger-unchanged.md) | One finger and every other input work as before |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | A pinch defers the cull to the next frame, as the wheel does | the perf gate in CI passes | `perf:ci` job |
| NFR-002 | Docs | The prose check passes on each changed file | exit 0 | `prose-check.mjs check` |

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| `StickyScene.tsx` pointer handlers change | 30 files under `src/canvas-web/test` and `src/e2e/tests` name the scene, among them `right-drag-pan.test.tsx`, `multi-select.test.tsx`, and `pan-zoom.spec.ts` | U2 |
| New gesture module | none found | U1 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/touchGesture.ts` | new | U1 |
| `src/canvas-web/test/touch-gesture.test.ts` | new | U1 |
| `src/canvas-web/src/StickyScene.tsx` | 05bd2b13 | U2 |
| `src/canvas-web/test/touch-pan.test.tsx` | new | U2 |
| `src/e2e/tests/touch-pan.spec.ts` | new | U3 |
| `src/canvas-web/docs/test-coverage.md` | 0dded9b1 | U4 |
| `src/e2e/docs/test-coverage.md` | 0dded9b1 | U4 |
| `src/canvas-web/component.yml` | 0dded9b1 | U4 |
| `docs/decisions-index.md` | 0dded9b1 | U4 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `touchGesture.ts` and its test | 1 | first unit, and U2 uses it | none |
| U2 | U1 | `StickyScene.tsx` and `touch-pan.test.tsx` | 2 | uses U1 | `StickyScene.tsx` |
| U3 | U2 | `touch-pan.spec.ts` | 3 | needs U2 | none |
| U4 | U3 | `docs/decisions-index.md`, the coverage docs, and the manifest | 4 | names U1 to U3 | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Chromium turns CDP touch events into `touch` pointer events | The spec needs another input route |

## Open Questions

None.
