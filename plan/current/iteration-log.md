---
title: "Iteration Log - 0000002-eventstorming-stickies"
summary: "Execution log for the agent session."
status: "active"
version: "0.2.0"
---
# Iteration Log - 0000002-eventstorming-stickies

> **Audience:** The ship phase's build assessment (P4) and post-run technical review. This is NOT the PR changelog. The PR changelog, written at the start of ship, is the audit trail for PR reviewers.

**Skill:** ravintio-implement
**Date:** 2026-12-09T03:10:00Z
**Wave:** none

## Iteration Steps Completed

| Phase | Status | Gate Result | Notes |
|-------|--------|-------------|-------|
| P0 - Discovery | pass | Design confirmed: yes | 9 self-check exchanges, no human rounds |
| P1 - Plan | pass | All artifacts produced: yes | 2 ADRs (0006 and 0007), 1 migration proposal (M-002) |
| P2 - Implement | pass | Implementation complete: yes | 1 deviation: one TDD track agent per requirement |
| P3 - Validate and Accept | pass | Accepted: yes | 12 of 12 criteria verified in the running app |
| P4 - Ship | pass | Archived and PR raised: yes | |

## Requirement Changes During Run

| Change | Phase Active | Classification | Action Taken |
|--------|-------------|----------------|-------------|
| None | - | - | - |

The dispatch departure (one track agent runs the test-writer, implementer, and refactor steps for a requirement) changes the process, not a requirement. The build log records it.

## Self-Correct Log

- REQ-001: one refactor cycle. The patch validator also checked add input, so it became `assertValidFields`. The suite passed.
- REQ-002: one refactor cycle. `applyStyle` mixed shape and label geometry, so it split into `boundingBox` and `labelArea`. The suite passed.
- REQ-003: one refactor cycle. The add and edit forms repeated the kind select, so `KindSelect` became a shared component. The suite passed.
- REQ-003: the new "Edit" and "Delete" buttons changed the list item text. The unit tests and the Playwright spec now read the `.sticky-label` span.
- Migration M-002 is additive (ADR-0007). The `board-model` code applies it with a default on read. No data step ran.

## Quirks

| Component | Quirk |
|-----------|-------|
| canvas-web | After a delete, the next added sticky can land on an existing one |
| canvas-web | The edit form keeps its draft and saves only the fields this collaborator changed |
| canvas-web | A remote move of a sticky under drag shows only after pointer up, and the drag's end position wins |
| canvas-web | A drag that ends at the stored position writes nothing |

Each quirk lives in `src/canvas-web/docs/quirks.md` and in `quality.quirks` of its `component.yml`.

## Recommended Improvements

- ADR-0006 and ADR-0007 read `status: "proposed"`. Ship should set them to accepted.
- The migration proposal `proposed-add-sticky-kind.md` keeps its `proposed` name and status, while the data contract lists M-002 as applied. Ship may rename it or mark it applied.
- The legend comes from the DDD Crew sources, because eventstorming.com failed DNS. A later row should check the colours against eventstorming.com.
- No test covers PixiJS pointer drag in a real browser. The Playwright suite moves stickies through the edit form.
- Full keyboard coverage and axe checks wait for roadmap row 11.
- The sync server still accepts any document content, so a client that skips `board-model` can write an unknown kind. Readers fall back to the domain-event style.
