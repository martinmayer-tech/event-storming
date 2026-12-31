---
title: "Requirement: REQ-001 - Both sets run"
summary: "Each commit and push runs the secret scan, then the pack hook of the same name."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Both sets run

**Feature:** 0000225-hooks-both-sets
**Source:** US-001
**Priority:** must-have

## User Story

As a developer, I want each commit and push to run the secret scan and the pack hooks, so that neither check drops out.

## Functional Requirements
- `pre-commit` runs the secret scan, then the pack `pre-commit`.
- `pre-push` reads the pushed refs once, and gives them to the secret scan loop and then to the pack `pre-push`.
- `commit-msg` runs the pack `commit-msg` with the message file.
- A missing or non-executable pack hook counts as a pass.

## Acceptance Criteria
- [ ] AC-1: All three pack hooks run
  - Given a repository with `.githooks` and the pack hooks
  - When a commit and a push run
  - Then each pack hook runs with the arguments of Git
- [ ] AC-2: A secret still blocks
  - Given a staged secret
  - When the commit runs
  - Then the scan refuses it, and the pack `pre-commit` does not run
- [ ] AC-3: Both get the refs
  - Given a push of two branches
  - When `pre-push` runs
  - Then the scan checks each new commit, and the pack `pre-push` reads the same ref lines

## Dependencies
- ADR-0224
