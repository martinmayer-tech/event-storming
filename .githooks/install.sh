#!/usr/bin/env bash
# Turns on the hooks in .githooks. The root prepare script runs it on pnpm install (ADR-0225).
# The pack setup sets core.hooksPath to its own hooks in .git/config on every run.
# Git reads the worktree config after .git/config, so the value there keeps .githooks.
# The hooks here call the pack hooks in turn, through run-pack-hook.sh.
set -euo pipefail

git config core.hooksPath .githooks
git config extensions.worktreeConfig true
git config --worktree core.hooksPath .githooks
