---
title: "Backlog Entry: 0000269 - A documented path for a CI fix after the P4 archive"
summary: "P4 archives plan/current/ before CI runs, so gate-write refuses a CI fix in src/ and the pack names no way past it."
status: "open"
priority: "medium"
theme: "pipeline"
---
# Backlog Entry: 0000269 - A documented path for a CI fix after the P4 archive

**Source feature:** 0000241-minimap-and-zoom-to-fit

**Source phase:** P4

**Deferral source:** discovered mid-flight

**Human request:** none

**Date filed:** 2027-01-02

---

## Problem

P4 Step 5 moves `plan/current/` into `plan/_archive/` before Step 9 pushes and Step 10 waits for CI. The ship reference says to fix a failed check on the branch. After the archive, gate-write refuses every edit under `src/`, because `plan/current/design.md` and `plan/.orchestrator-active` are gone. On PR 290 two CI failures needed code fixes. The agent stopped, and a supervisor decision then reopened the run by hand.

## Suggested Action

Document a reopen step in `ship-ci-and-merge.md`, backed by a script such as `run-reopen.mjs {feature-id}`.

1. The script copies the archived `design.md` back to `plan/current/` and restores `plan/.orchestrator-active`.
2. The agent makes the fix and logs `Rework:` lines in the archived build log.
3. The script removes `plan/current/` and the sentinel again and checks the archive.

Another option is to let gate-write accept a confirmed design in the newest archive while an open PR names that feature.

## Why Deferred

It changes a pack skill and a hook, which sits outside bundle 4 of the twenty-second goal.
