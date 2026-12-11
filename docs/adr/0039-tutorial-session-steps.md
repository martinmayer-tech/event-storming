---
title: "ADR 0039: Tutorial session steps and progress by step id"
summary: "The tutorial gains ten session steps with sections, a note flag in the snapshot, and progress stored by step id."
status: "accepted"
component: "canvas-web"
version: "0.18.0"
---
# ADR-0039 - Tutorial session steps and progress by step id

**Feature:** 0000027-tutorial-eventstorming
**Decided by:** agent
**Date:** 2026-12-11T22:18:29Z

## Context

ADR-0038 stores the step index. Steps added before `finish` would move a saved index to another step. A technology note step needs to see notes, but the snapshot holds no text. The session runs through three phases, and `PHASE_KINDS` offers aggregates only in Software Design.

## Decision

- Ten steps join between `timeline` and `finish`, in eventstorming.com order. Each phase step comes before the kinds that phase offers.
- Each step names its section. The four session sections run from Big Picture to Technology, and the finish step sits in Wrap-up. The panel shows the section above the step count.
- A snapshot sticky gains `note`, true when the sticky holds a technology note. It never holds the note text.
- The arrange step needs two domain events moved at least 50 canvas units since the step began.
- Progress version 2 stores `stepId`. Version 1 maps its index through the six step ids of 0000026. An unknown id loads as no progress.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep the index and append steps after `finish` | No format change | The finish step would sit mid-way | The finish step must stay last |
| Drop version 1 progress | Simpler code | Learners from 0000026 restart | A six-entry map costs little code |
| Store the note text length | Shows an empty note | Still a text-derived value | A flag is enough, since board-model drops empty notes |
| Check the timeline by x order | Matches a timeline | The grid placement can pass the check with no move | A move shows the learner acted |

## Consequences

**Positive:**
- Later rows add steps anywhere without moving saved progress.
- A learner sees which session phase each step belongs to.

**Negative:**
- The version 1 map stays in code until a later row drops it.

## Related ADRs

- ADR-0038 - related-to
- ADR-0024 - related-to
