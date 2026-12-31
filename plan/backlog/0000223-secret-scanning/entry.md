---
title: "Backlog Entry: 0000223 - Secret scanning with gitleaks"
summary: "gitleaks scans every commit in CI, and Git hooks scan before each commit and push, so secrets never leave the computer."
status: "open"
priority: "high"
theme: "security"
---
# Backlog Entry: 0000223 - Secret scanning with gitleaks

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-31

**Date filed:** 2026-12-31

---

## Problem

Nothing stops a secret from reaching the repository. The repository has no secret scan and no Git hooks.

## Suggested Action

- Add a CI job that scans the whole history with gitleaks, pinned by digest.
- Add tracked pre-commit and pre-push hooks that run the same scan, and turn them on with `pnpm install`.
- Allow exact made-up values only. Scan the history once, and report what it finds without values.
