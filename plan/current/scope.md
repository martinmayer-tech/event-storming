---
title: "Scope - Both sets of Git hooks run"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - Both sets of Git hooks run

**Feature:** 0000225-hooks-both-sets
**Version:** e2e 0.55.0

## In Scope

- `.githooks/run-pack-hook.sh`, which runs the pack hook of the same name.
- `pre-commit` and `pre-push` run the secret scan, then the pack hook. A new `commit-msg` calls the pack hook.
- `.githooks/install.sh` sets the hooks path in `.git/config` and in the worktree config. The prepare script runs it.
- The hook tests and the README.

## Out of Scope

- Any edit to `ravintio-north-star/`.
- Any edit to `.claude/settings.json`.

## Deferred

- A doctor check that accepts a hooks path whose hooks call the pack hooks. Until upstream adds it, the doctor flags `core.hooksPath`.
