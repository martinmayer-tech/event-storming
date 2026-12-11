---
title: "Backlog Entry: 0000021 - Branch reset push after merge"
summary: "The push inside branch-reset.mjs failed after the 0000015 and 0000018 merges. A plain git push -u worked."
status: "open"
priority: "medium"
theme: "pack"
---
# Backlog Entry: 0000021 - Branch reset push after merge

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-11

---

## Problem

After the 0000015 and 0000018 squash merges, the push inside `ravintio-north-star/scripts/branch-reset.mjs` failed. The merge deletes the remote branch. A plain `git push -u origin {branch}` worked each time. After the 0000019, 0000020, and PR #19 merges, the script printed `branch-reset: lease` and worked.

## Suggested Action

Reproduce both paths, the lease push and the upstream push, against a deleted remote branch. Make the script fall back to `git push -u` when the lease push fails because the remote branch is gone.

## Why Deferred

Filed when the human set the backlog goal on 2026-12-11.
