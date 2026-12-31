---
title: "Requirement: REQ-003 - Hourly backups"
summary: "The server backs up and drills every hour, keeps hourly and daily backups, and alerts on a backup over two hours old."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Hourly backups

**Feature:** 0000226-sre-safe-ops
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator, I want the server to back up every hour, so that a fault loses at most an hour of my board.

## Functional Requirements
- `backup.sh` starts a backup every `BACKUP_INTERVAL_MINUTES`, by default 60, counted from the start of the last one.
- The drill runs on every backup, with a limit of the interval.
- A failed save tries again after 10 minutes. A failed drill waits for the next interval.
- Every backup stays for `BACKUP_KEEP_HOURS`, by default 48. Older ones keep the first of each UTC day, for `BACKUP_KEEP_DAYS`.
- `offsite.sh` copies every backup, and the heartbeat stops when the newest is older than the interval plus 60 minutes.
- The north-star limit becomes 1 hour of board changes, and 75 minutes after a disk loss.

## Acceptance Criteria
- [ ] AC-1: a backup every hour
  - Given the backup loop
  - When a backup and its drill take some minutes
  - Then the next one starts an interval after the last one started
- [ ] AC-2: hourly and daily retention
  - Given backups from the last 20 days
  - When a backup ends
  - Then every backup of the last 48 hours stays, older days keep their first, and nothing older than the days kept stays
- [ ] AC-3: the monitor follows the interval
  - Given a newest backup older than the interval plus 60 minutes
  - When the offsite round runs
  - Then it sends no heartbeat and names the age

## Dependencies
- ADR-0165, ADR-0167, ADR-0214, ADR-0228

## Input Validation

- [ ] Input source: three settings in `deploy/server/.env`
- [ ] Allowed character pattern: whole numbers
- [ ] maximum length: none
- [ ] Failure behaviour: the script stops with the name of the setting
- [ ] Logging policy: none
