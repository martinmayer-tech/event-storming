---
title: "Backlog Entry: 0000212 - Chat and Voice panels when the proximity service is missing"
summary: "Keep both panels below the top bar, and make Chat say and do what Voice does while the service is unavailable."
status: "open"
priority: "high"
theme: "ui"
---
# Backlog Entry: 0000212 - Chat and Voice panels when the proximity service is missing

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

On the live server at 0.58.0, with no proximity service, the human saw three faults at about 370 pixels wide:

- The top of the Chat panel, with its heading and close button, sits partly under the top bar.
- Chat says only "Chat is unavailable", yet keeps an editable message box and a character counter. Voice says that everything else still works, and turns off its button.
- The intro of Chat says "canvas", while the rest of the app says "board".

## Suggested Action

- Keep every side panel below the top bar, at narrow and desktop widths.
- While chat is unavailable, say "Chat is unavailable right now. Everything else on the board still works." Turn off the message box and Send, and drop the counter. Screen readers hear the status.
- Write both intros in one style, with "board".
