---
title: "Requirement: REQ-001 - Update with rollback"
summary: "update.sh updates the app and goes back to the old version when a check fails."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Update with rollback

**Feature:** 0000226-sre-safe-ops
**Source:** US-001
**Priority:** must-have

## User Story

As the operator, I want an update that rolls back on a failed check, so that a bad release never leaves the server down.

## Functional Requirements
- `deploy/server/update.sh [ref]` moves the server to `ref`, by default `origin/main`, after a fetch.
- Before it changes anything, it refuses changed tracked files, a target that is not newer, and a proximity service that misses the target's contract.
- It saves a backup, and stops if the backup fails or its drill fails.
- It writes `last-update.txt` beside the settings file with the old commit, the target, the backup, and the result.
- Its checks: `compose.sh up --build --wait` succeeds, the version answer names the target commit, and the public addresses answer through the proxy.
- On a failed check it moves back to the old commit and rebuilds it. If the schema changed, it restores the backup first. It never touches the proximity service.
- Exit codes: 0 updated, 2 refused with nothing changed, 6 rolled back, 7 the rollback failed too.

## Acceptance Criteria
- [ ] AC-1: a good update
  - Given a running server and a newer commit
  - When the operator runs `update.sh`
  - Then the server runs the newer commit, the checks pass, and the record says `result=updated`
- [ ] AC-2: a failed update rolls back
  - Given a newer commit whose services fail their health checks
  - When the operator runs `update.sh`
  - Then the server runs the old commit again, its checks pass, and the script ends with 6
- [ ] AC-3: nothing changes on a refusal
  - Given changed tracked files, an older target, a failed backup, or a proximity service that misses the target
  - When the operator runs `update.sh`
  - Then the script ends with 2 and the commit and the containers stay as they were

## Dependencies
- ADR-0165, ADR-0214, ADR-0220, ADR-0226

## Input Validation

- [ ] Input source: one optional git ref argument
- [ ] Allowed character pattern: what `git rev-parse --verify` accepts as a commit
- [ ] maximum length: none
- [ ] Failure behaviour: exit 2 with the reason, and no change
- [ ] Logging policy: no setting reaches the output
