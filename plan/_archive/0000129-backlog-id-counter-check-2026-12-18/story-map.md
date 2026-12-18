---
title: "Story Map - 0000129-backlog-id-counter-check"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000129-backlog-id-counter-check

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Reserve an id | Read the counter | US-001 | REQ-001 |
| Reserve an id | Raise a low counter past the ids in use | US-001 | REQ-001 |
| Reserve an id | Fail CI on a low counter | none | gap: out of scope |

## Gaps

- A CI check stays out of scope. The reservation itself now corrects a low counter.
