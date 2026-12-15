---
title: "Story Map - 0000123-playwright-browser-coverage"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000123-playwright-browser-coverage

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Check a change before merge | Run the suite in each engine | US-001 | REQ-001 |
| Check a change before merge | Run voice with a fake microphone in Firefox and WebKit | none | gap: out of scope |

## Gaps

- Voice outside Chromium has no Playwright fake microphone. See `scope.md`.
