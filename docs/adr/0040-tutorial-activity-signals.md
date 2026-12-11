---
title: "ADR 0040: Tutorial activity signals for collaboration steps"
summary: "Step checks gain an activity input with a person count and page events, kept in memory only."
status: "accepted"
component: "canvas-web"
version: "0.19.0"
---
# ADR-0040 - Tutorial activity signals for collaboration steps

**Feature:** 0000028-tutorial-collaboration
**Decided by:** agent
**Date:** 2026-12-11T22:39:03Z

## Context

ADR-0038 checks a step against canvas snapshots only. Sharing, presence, and history leave no trace in the canvas document. The collaboration steps need to see a sent invite, a second person, and an opened panel. Roadmap row 0000029 needs the same for chat and voice.

## Decision

- A step check takes a third argument, `TutorialActivity`. Its `people` field counts the people in the last presence push. Its `events` field lists the tutorial events since the step began.
- A tutorial event is a name from a fixed union, such as `invite-sent` or `history-opened`. It holds no email, name, or text.
- `CanvasPage` keeps the event list in page memory. A panel reports an event through an optional callback.
- `TutorialPanel` notes the list length when a step begins and passes only later events to the check.
- Events never reach localStorage. Stored progress stays at version 2.
- Four steps join before `finish` in a Collaboration section: `collaboration`, `share-canvas`, `presence`, and `history`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Read the access list from the share API in the check | Shows the real member list | A check would call the server, and a viewer gets a refusal | Checks stay pure and offline |
| Store events with progress | Survives a reload | A new stored field and format version | The learner can repeat an action in seconds |
| Count a second tab as a second person | Lets a lone learner pass | The server keeps one entry per subject | ADR-0023 sets one entry per person |
| Mark the steps done on **Next** with no check | No new input | The learner does not have to act | The north star asks people to learn by doing |

## Consequences

**Positive:**
- Row 0000029 adds chat and voice events with no new mechanism.
- Checks stay pure functions, so unit tests need no server.

**Negative:**
- A reload clears the events of the current step.
- A learner alone on a canvas needs a second account, or skips the presence step.

## Related ADRs

- ADR-0038 - related-to
- ADR-0039 - related-to
- ADR-0023 - related-to
