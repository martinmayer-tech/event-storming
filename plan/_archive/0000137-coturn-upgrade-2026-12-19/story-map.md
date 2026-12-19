---
title: "Story Map - 0000137-coturn-upgrade"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000137-coturn-upgrade

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Talk by voice | Relay audio when no direct route exists | US-001 | REQ-001 |
| Run the relay | Refuse private and special peers | US-001 | REQ-001 |
| Run the relay | Limit bandwidth | none | gap: out of scope |

## Gaps

- A bandwidth limit stays out of scope. The quotas bound the number of relays.
