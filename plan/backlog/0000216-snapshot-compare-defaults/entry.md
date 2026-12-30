---
title: "Backlog Entry: 0000216 - Snapshot compare choices on the first paint"
summary: "The compare choices of the snapshots list show the two newest snapshots from the first paint, so the snapshots unit test no longer fails at random."
status: "open"
priority: "high"
theme: "quality"
---
# Backlog Entry: 0000216 - Snapshot compare choices on the first paint

**Source feature:** 0000198-export-snapshots

**Source phase:** none (main CI failure)

**Deferral source:** main CI run 52811602776, attempt 1, and a full local run for 0000211

**Date filed:** 2026-12-30

---

## Problem

The `snapshots.test.tsx` test "lists the added, removed, moved, and changed stickies under headings, with a marked picture" failed twice at random. It found the newest snapshot in **From**, where the older one belongs.

`SnapshotSection` set its default compare choices in an effect after the list arrived. The first paint of the list had no choice, so both selects showed the newest snapshot, and **Compare** was off. The effect fixed the choices one render later. The test read **From** as soon as the list appeared, and sometimes that was before the effect ran.

## Suggested Action

- Work out the default choices during the render, so the first paint of the list shows the two newest snapshots, oldest first.
- Add a unit test that reads the choices at the first paint of the list.
