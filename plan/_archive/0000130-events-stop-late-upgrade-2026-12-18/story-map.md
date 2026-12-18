---
title: "Story Map - 0000130-events-stop-late-upgrade"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000130-events-stop-late-upgrade

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Stop the server | Close open streams | US-001 | REQ-001 |
| Stop the server | Refuse a stream admitted during stop | US-001 | REQ-001 |
| Stop the server | Drain Hocuspocus connections | none | gap: out of scope |

## Gaps

- Hocuspocus connections stay out of scope. The review found no fault there.
