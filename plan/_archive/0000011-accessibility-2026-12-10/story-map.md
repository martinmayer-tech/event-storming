---
title: "Story Map - 0000011-accessibility"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000011-accessibility

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Reach the map | Tab to the "Canvas view" region and see its focus outline | US-001 | REQ-001 |
| Reach the map | Pan with the arrow keys, or faster with Shift | US-001 | REQ-001 |
| Reach the map | Zoom in, zoom out, and reset with "+", "-", and "0" | US-001 | REQ-001 |
| Reach the map | Tab away and find that the keys no longer move the view | US-001 | REQ-001 |
| Reach the map | Hear each sticky read out from inside the Pixi canvas | none | gap: out of scope |
| Arrange the map | Press "Move" on a sticky in the Stickies list | US-002 | REQ-002 |
| Arrange the map | Nudge the sticky with the arrow keys, or faster with Shift | US-002 | REQ-002 |
| Arrange the map | Hear the new position from a polite live region | US-002 | REQ-002 |
| Arrange the map | End the move with Enter or Escape and keep focus on "Move" | US-002 | REQ-002 |
| Arrange the map | See the nudge reach another browser within 200 ms | US-002 | REQ-002 |
| Arrange the map | Find no "Move" button as a viewer | US-002 | REQ-002 |
| Arrange the map | Add, edit, and delete a sticky by keyboard | US-005 | REQ-005 |
| Use the panels | Open Share, History, or Pain points and land on its heading | US-003 | REQ-003 |
| Use the panels | Close a panel with Escape and land back on its toggle | US-003 | REQ-003 |
| Use the panels | Cancel the sticky edit form with Escape | US-003 | REQ-003 |
| Use the panels | Change the key bindings in a setting | none | gap: out of scope |
| Tell kinds apart | See one outline shape per kind on the canvas at every zoom | US-004 | REQ-004 |
| Tell kinds apart | Match each shape to its name in the legend | US-004 | REQ-004 |
| Guard the gains | Run axe-core over every app page state in CI | US-005 | REQ-005 |
| Guard the gains | Drive every canvas action by keyboard in two browsers in CI | US-005 | REQ-005 |
| Guard the gains | Check the Keycloak sign-in page with axe-core | none | gap: out of scope |

## Gaps

- Screen reader output from inside the Pixi canvas: the brief puts it out of scope. The Stickies list stays the accessible view of the map.
- A setting for key bindings: the brief puts it out of scope. The fixed keys follow common canvas tools.
- axe-core on the Keycloak sign-in page: the brief puts it out of scope. The identity provider serves that page, not this app.
