---
title: "Requirement: REQ-002 - Setup keeps the hooks"
summary: "A later pack setup run keeps .githooks as the hooks path."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-002 - Setup keeps the hooks

**Feature:** 0000225-hooks-both-sets
**Source:** US-002
**Priority:** must-have

## User Story

As a developer, I want a later pack setup run to keep both sets, so that I don't have to fix the hooks again.

## Functional Requirements
- `pnpm install` runs `.githooks/install.sh` through the prepare script.
- `install.sh` sets `core.hooksPath` to `.githooks` in `.git/config` and in the worktree config.

## Acceptance Criteria
- [ ] AC-1: Setup keeps the hooks
  - Given `install.sh` has run
  - When setup runs `git config core.hooksPath ravintio-north-star/hooks`
  - Then Git still runs the hooks in `.githooks`
- [ ] AC-2: Install turns them on
  - Given the root `package.json`
  - When `pnpm install` runs the prepare script
  - Then the script runs `.githooks/install.sh`

## Dependencies
- REQ-001
