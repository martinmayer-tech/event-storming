---
title: "Scope - Tutorial actions survive a reload"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.22.0"
---
# Scope - Tutorial actions survive a reload

**Feature:** 0000031-tutorial-reload-events
**Version:** 0.22.0

## In Scope

- Progress version 3 with `events` and `heard` (REQ-001, ADR-0044).
- The panel merge and save of step actions (REQ-001).
- Loading version 1 and 2 records with no actions (REQ-002).
- A Playwright reload test.

## Out of Scope

- Progress across browsers (story map gap).
- Any server change.

## Deferred

- Progress on the sync server: row 0000032. Until then, progress stays in one browser.
