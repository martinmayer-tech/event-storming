---
title: "Story Map - 0000128-clean-clone-baseline-install"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000128-clean-clone-baseline-install

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Run the P0 baseline | Install locked packages in the clean clone | US-001 | REQ-001 |
| Run the P0 baseline | Run the suite in the clean clone | US-001 | REQ-001 |
| Run the P0 baseline | Install in the pack script for every repo | none | gap: out of scope |

## Gaps

- An install step in the pack script stays out of scope. Each repo names its own install in `baselineCommand`.
