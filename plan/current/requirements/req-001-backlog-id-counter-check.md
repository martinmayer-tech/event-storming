---
title: "Requirement: REQ-001 - Backlog id counter check"
summary: "A reservation never returns an id at or below an id in use."
status: "active"
version: "0.18.2"
---
# Requirement: REQ-001 - Backlog id counter check

**Feature:** 0000129-backlog-id-counter-check
**Source:** US-001
**Priority:** must-have

## User Story

As the agent, I reserve an id, so that it never repeats an id in use.

## Functional Requirements
- Component: ravintio-north-star (ADR-0144).
- `reserve-id.mjs` finds the highest id in use under the plan folder. That covers folder and file names, and the feature ids in `plan/roadmap.md` rows.
- If the counter is at or below that id, the script reserves from that id plus one. It prints one stderr line that names both values.

## Acceptance Criteria
- [ ] AC-1: Low counter
  - Given a counter of `0000043` and a roadmap row for `0000127-x`
  - When the script reserves 2 ids
  - Then it prints `0000128` and `0000129`
  - And the counter reads `0000130`
  - And stderr names `0000043` and `0000127`
- [ ] AC-2: High counter
  - Given a counter of `0000200` and an archive folder `0000005-old`
  - When the script reserves 1 id
  - Then it prints `0000200` and writes nothing to stderr

## Dependencies
- None

## Input Validation

- [ ] Input source: names under `plan/` and the text of `plan/roadmap.md`
- [ ] Allowed character pattern: seven digits then a hyphen
- [ ] maximum length: seven digits
- [ ] Failure behaviour: a missing roadmap or folder counts as no id
- [ ] Logging policy: one stderr line on a raised counter
