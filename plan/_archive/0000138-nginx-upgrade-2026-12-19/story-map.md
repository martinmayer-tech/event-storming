---
title: "Story Map - 0000138-nginx-upgrade"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000138-nginx-upgrade

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Open the app | Load the page | US-001 | REQ-001 |
| Run the app | Keep the page server up to date | US-001 | REQ-001 |
| Run the app | Run nginx without root | none | gap: out of scope |

## Gaps

- Running nginx without root stays out of scope. The image holds static files only.
