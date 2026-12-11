---
title: "Story Map - 0000026-tutorial-engine"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000026-tutorial-engine

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Learn by doing | Read what EventStorming and Big Picture are | US-001 | REQ-001 |
| Learn by doing | See a step turn complete when the canvas meets it | US-001 | REQ-001 |
| Learn by doing | Have a step ignore stickies that existed before it began | US-001 | REQ-001 |
| Run chaotic exploration | Set the canvas phase to Big Picture | US-002 | REQ-002 |
| Run chaotic exploration | Add a first domain event | US-002 | REQ-002 |
| Run chaotic exploration | Add four more domain events | US-002 | REQ-002 |
| Run chaotic exploration | Move a domain event along the timeline | US-002 | REQ-002 |
| Run chaotic exploration | Read the summary and the next sections | US-002 | REQ-002 |
| Use the panel | Open the panel from the **Tutorial** button | US-003 | REQ-003 |
| Use the panel | Move with **Back**, **Next**, **Skip step**, and **Restart** | US-003 | REQ-003 |
| Use the panel | Hear step completion through a live region | US-003 | REQ-003 |
| Use the panel | Read why a viewer cannot do the steps | US-003 | REQ-003 |
| Keep progress | Reload and return to the same step | US-004 | REQ-004 |
| Keep progress | Sign out and leave no progress behind | US-004 | REQ-004 |
| Keep progress | Continue progress in another browser | none | gap: out of scope |
| Learn later sections | Learn timeline, hotspots, and later EventStorming steps | none | gap: out of scope |
| Check the whole path | Follow the steps in one browser while a second browser sees the stickies | US-003 | REQ-003 |

## Gaps

- Progress in another browser: ADR-0038 keeps progress in the browser.
- Later sections: ADR-0037 gives them to rows 24 to 26, already on the roadmap.
