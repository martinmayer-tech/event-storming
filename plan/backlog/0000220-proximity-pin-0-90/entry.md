---
title: "Backlog Entry: 0000220 - The proximity pin moves to 0.90.0"
summary: "The app moves to the proximity service and SDK 0.90.0, of contract 1.1.0. The voice icons light from the speaking list, people turn their icon, and the live service updates on its own schedule."
status: "open"
priority: "high"
theme: "collaboration"
---
# Backlog Entry: 0000220 - The proximity pin moves to 0.90.0

**Source feature:** 0000219-voice-icons

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-31

**Date filed:** 2026-12-31

---

## Problem

The app pins the proximity service at 46b31dd, with SDK 0.88.1. That SDK has no speaking list, no level, and no way to turn, so the voice icons of 0000219 stay faint and face up. The proximity repository merged 0.90.0, of contract 1.1.0, at e39c650.

## Suggested Action

- Move the commit and the file in `vendor/` together. Check that the image cache key, the guide's links, and the joint install job follow.
- Switch on the speaking list, the levels, `face()`, and `person.facing`, and turn on the turn controls.
- Map the new code `contract-mismatch` to a plain message in the Chat and Voice panels.
- Add a browser test of turning and of the speaking list.
- Let the live service update on its own schedule. The app's guide checks only that the live contract is new enough for the SDK.
