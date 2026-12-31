---
title: "Backlog Entry: 0000224 - Update the RAVINTIO North Star pack"
summary: "The pack moves to upstream d2ee79b, product 0.53.0, and keeps the two local edits that upstream lacks."
status: "open"
priority: "medium"
theme: "tooling"
---
# Backlog Entry: 0000224 - Update the RAVINTIO North Star pack

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-31

**Date filed:** 2026-12-31

---

## Problem

The pack in `ravintio-north-star/` predates upstream d2ee79b, product 0.53.0, which adds guards and a goal queue.

## Suggested Action

- Run `setup.sh claude-code --update` from a clean export of upstream main.
- Keep the local edits that upstream lacks, and check that the batched-marker waiver still holds.
- Keep the gitleaks hooks, and run the pack's tests and the repository's checks.
