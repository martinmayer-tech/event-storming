---
title: "Backlog Entry: 0000222 - Join and leave sounds of voice"
summary: "A soft chime plays when another person joins or leaves the voice you're in, with a polite message and a switch in the Voice panel."
status: "open"
priority: "medium"
theme: "collaboration"
---
# Backlog Entry: 0000222 - Join and leave sounds of voice

**Source feature:** 0000220-proximity-pin-0-90

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-31

**Date filed:** 2026-12-31

---

## Problem

Nothing tells a person in voice that someone joined or left, unless they look.

## Suggested Action

- Play a short rising chime for a join and a falling one for a leave, made with Web Audio, while the person is in voice.
- Count people, not tabs. Wait out reconnects, and play at most one sound per 1.5 s.
- Pair each sound with a polite message. Add a **Join and leave sounds** switch in the **Voice** panel, on by default.
