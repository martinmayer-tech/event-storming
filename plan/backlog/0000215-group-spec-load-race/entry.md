---
title: "Backlog Entry: 0000215 - A steady direct and group chat spec"
summary: "The group step of direct-group-chat.spec.ts waits for the groups to load and for each save, so it no longer fails at random in CI."
status: "open"
priority: "high"
theme: "quality"
---
# Backlog Entry: 0000215 - A steady direct and group chat spec

**Source feature:** 0000214-direct-and-group-chat

**Source phase:** none (main CI failure)

**Deferral source:** main CI run 52803719541, attempt 1

**Date filed:** 2026-12-30

---

## Problem

`direct-group-chat.spec.ts` failed in the Chromium e2e job on main at commit 40796250, at a different step on each try. The first try found no **Talk with** choice for Bob after he joined the group again. The retry found no notice that Bob's group voice had ended.

The spec's `setGroup` helper asked whether the group existed before the **Groups** section had fetched its groups. With the group still missing, the helper pressed **New group** and saved a second group with the same name. The server refused it as taken, so the members never changed. The helper waited only for the group name in the list, which was already there.

## Suggested Action

- Wait in `setGroup` until the **Groups** section shows its list, or says the board has no group.
- After **Save group** or **Make group**, wait until the form closes with no alert, which happens only once the server saves the group.
