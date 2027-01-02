---
title: "Backlog Entry: 0000232 - One name per person across the board"
summary: "The voice label shows a person's first name while the people list and chat show their username, so one person appears under two names."
status: "open"
priority: "medium"
theme: "names"
---
# Backlog Entry: 0000232 - One name per person across the board

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2027-01-02

---

## Problem

In the live test on 2027-01-02 (0.64.0), one account showed under two names. Its voice icon read `Martin-Test002`, while **People on this canvas** and the chat showed the username `mjm-test002`.

`iconLabel` in `src/canvas-web/src/voiceIcons.ts` (line 45) returns `firstName ?? name`. The people list, chat, and history show `name`, which is the username. Since 0000229, people pick their own username and give a first and last name at set-up, so both values always exist and always differ.

## Suggested Action

Pick one display name for a person and use it everywhere: the people list, the voice icon, chat, history, mentions, and the agent API. The human decided on 2027-01-02: "suggest usernames across the board". So the username is the display name everywhere, and the first and last name can show in a tooltip or on the Team page. Keep the subject id as the key, so renames from ADR-0234 still follow. Record the choice in an ADR.

## Why Deferred

The human asked for it to be logged, not built now.
