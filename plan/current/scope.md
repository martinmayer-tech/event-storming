---
title: "Scope - Voice step with a listener"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.21.0"
---
# Scope - Voice step with a listener

**Feature:** 0000030-tutorial-voice-listener
**Version:** 0.21.0

## In Scope

- A `heard` flag in the joined voice state from a stats poll (REQ-001, ADR-0043).
- A `heard` field in the tutorial activity and a voice step that checks it (REQ-002).
- New voice step text.
- A Playwright test with two browsers and fake media.

## Out of Scope

- Any server or signalling change.
- A "Someone hears you" label in the voice panel (story map gap).

## Deferred

- Tutorial actions that survive a reload: row 0000031. Until then, a reload needs the learner to join voice again.
