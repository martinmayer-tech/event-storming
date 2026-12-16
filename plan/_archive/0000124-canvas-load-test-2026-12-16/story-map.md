---
title: "Story Map - 0000124-canvas-load-test"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000124-canvas-load-test

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Size a busy canvas | Run people and agents on one canvas | US-001 | REQ-001 |
| Size a busy canvas | Read latency and convergence in a report | US-001 | REQ-001 |
| Size a busy canvas | Gate CI on the load result | none | gap: out of scope |

## Gaps

- A CI gate stays out of scope. The CI scale gate keeps 20 clients.
