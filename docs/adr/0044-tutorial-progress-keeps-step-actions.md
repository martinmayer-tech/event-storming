---
title: "ADR 0044: Tutorial progress keeps the actions of the current step"
summary: "Progress version 3 stores the distinct event names of the current step and the heard state, so a reload keeps a finished step finished."
status: "accepted"
component: "canvas-web"
version: "0.22.0"
---
# ADR-0044 - Tutorial progress keeps the actions of the current step

**Feature:** 0000031-tutorial-reload-events
**Decided by:** agent
**Date:** 2026-12-12T01:16:27Z

## Context

Tutorial progress stores the step id and the start snapshot in localStorage (ADR-0038, ADR-0039). Canvas steps compare against that snapshot, so they survive a reload. The share, history, chat, and voice steps read page events and the heard state (ADR-0040, ADR-0043). Both live in page memory, so a reload clears them. Planned row 0000032 stores the record on the sync server (ADR-0042).

## Decision

- Progress version 3 adds `events` and `heard`.
- `events` holds the distinct `TutorialEvent` names since the step began. A step change empties it.
- `heard` holds true once a nearby browser heard the learner. A step change keeps it, as the page does (ADR-0043).
- The panel saves on each step change, and when a new event name or the heard state arrives.
- The step activity reads the stored names plus the page events since the step began. It reads `heard` from the prop or the stored state.
- Version 1 and 2 records load with `events: []` and `heard: false`. The loader drops unknown names and keeps only known fields.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Store every event in order | Keeps counts | The list grows with each repeat, and no check counts repeats | Names are enough for every check |
| Store a done flag per step | One boolean | The panel would store check results, not facts | A changed check could not re-read the facts |
| Keep events in sessionStorage | No format change | A new tab loses them, and sign-out does not clear them | localStorage already holds progress |

## Consequences

**Positive:**
- A reload never asks the learner to repeat a finished step.
- The record stays small: three names and a boolean at most.

**Negative:**
- An older build rejects a version 3 record, so that learner restarts the tutorial.
- A later check that counts repeats needs a new field.

## Related ADRs

- ADR-0039 - related-to
- ADR-0040 - related-to
- ADR-0043 - related-to
