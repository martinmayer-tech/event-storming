---
title: "ADR 0225: The secret scan hooks call the pack hooks, and keep the hooks path"
summary: "core.hooksPath stays .githooks. Each hook there runs the pack hook of the same name after its own check. A worktree config value keeps the path when the pack setup runs again. The doctor flags the path until upstream accepts it."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0225 - The secret scan hooks call the pack hooks, and keep the hooks path

**Decided by:** agent. On 2026-12-31 the human ran the pack setup and asked to fix the hooks. The coordinator set the design of the hooks. The agent chose the worktree config value.
**Date:** 2026-12-31

## Context

Git runs hooks from one folder only. The pack setup runs `git config core.hooksPath ravintio-north-star/hooks` on every run, with no flag to skip it. That turned off the secret scan of ADR-0224. The pack doctor passes only when the path is the pack folder.

## Decision

- `core.hooksPath` stays `.githooks`.
- `.githooks/run-pack-hook.sh` runs `ravintio-north-star/hooks/{name}` with the same arguments and standard input, if the file is executable. A missing hook counts as a pass.
- `pre-commit` runs the secret scan first, then the pack hook. A secret stops the commit before the pack hook runs.
- `pre-push` reads the ref lines once. It gives them to the secret scan loop, then to the pack hook.
- A new `commit-msg` calls the pack hook.
- `.githooks/install.sh` sets the path in `.git/config`, turns on `extensions.worktreeConfig`, and sets the path in `.git/config.worktree`. The prepare script runs it.
- Git reads the worktree config after `.git/config`, so its value wins. A later setup run writes `.git/config` only, and the hooks path stays `.githooks`.

## Consequences

- Both sets run on each commit and push, with no edit to the pack.
- `setup.sh claude-code --doctor` reports `core.hooksPath is not ravintio-north-star/hooks`. The upstream ask is a doctor that accepts a hooks path whose hooks call the pack hooks, or a setup flag that keeps the path.
- A linked worktree reads `.git/config`, so it gets the pack hooks only after a setup run. Run `bash .githooks/install.sh` in it to fix that.
- Git older than 2.20 ignores the worktree value.

## Alternatives

- Edit the pack setup to keep the path. The pack is upstream code, so that edit would drop out at the next update.
- Point the path at the pack and call the secret scan from there. That edits the pack hooks.
- Reset the path in a Claude Code session hook. That edits `.claude/settings.json`, which setup owns.
