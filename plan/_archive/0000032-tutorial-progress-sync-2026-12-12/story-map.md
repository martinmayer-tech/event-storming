---
title: "Story Map - 0000032-tutorial-progress-sync"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000032-tutorial-progress-sync

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Do a step | Finish a step, so the panel saves progress | US-001 | REQ-001 |
| Do a step | The server stores the caller's record | US-002 | REQ-002 |
| Change browser | Sign in on another browser and open the canvas | US-001 | REQ-001 |
| Change browser | The page start pulls the record into the browser | US-001 | REQ-001 |
| Change browser | Open **Tutorial** at the saved step | US-001 | REQ-001 |
| Lose the network | The pull or the push fails | US-003 | REQ-003 |
| Watch two browsers at once | See a step change in the other open browser | none | gap: out of scope |
| Start again | Delete the server record from the app | none | gap: out of scope |

## Gaps

- Live push between open browsers: the brief names a resume on page start only.
- Deleting the record: the brief names no reset action.
