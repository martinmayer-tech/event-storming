---
title: "Story Map - 0000003-infinite-canvas"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000003-infinite-canvas

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Move around the map | Pan by drag on empty canvas | US-002 | REQ-002 |
| Move around the map | Pan by scroll or trackpad | US-002 | REQ-002 |
| Move around the map | Zoom at the pointer | US-002 | REQ-002 |
| Move around the map | Zoom with buttons and read the zoom level | US-002 | REQ-002 |
| Move around the map | Reset the view | US-002 | REQ-002 |
| Move around the map | Find a sticky added outside the view | none | gap: out of scope |
| Work at any zoom | Drag a sticky to the right canvas point | US-001 | REQ-001 |
| Work at any zoom | Read stickies when zoomed in, and see colours when zoomed out | US-003 | REQ-003 |
| Work on a large map | Pan and zoom 2,000 stickies smoothly | US-003 | REQ-003 |
| Measure performance | Seed a canvas with 2,000 stickies | US-004 | REQ-004 |
| Measure performance | Run the GPU suite on a MacBook and read its report | US-004 | REQ-004 |
| Guard performance | Run the CI suite and compare with the baseline | US-005 | REQ-005 |
| Guard performance | Update the baseline after an intended change | US-005 | REQ-005 |

## Gaps

- Find a sticky added outside the view: the brief puts placing new stickies in the view out of scope. The list still shows every sticky.
