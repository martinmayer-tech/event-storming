---
title: "ADR 0228: Backups every hour"
summary: "The server backs up and drills every hour, keeps every backup for 48 hours and one a day for 14 days, and copies each to Azure. The north-star limit tightens to one hour."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0228 - Backups every hour

**Decided by:** agent. The human set the twenty-first goal on 2026-12-30: backups run more often than daily. The agent chose the interval, the drill, the retention, and the copies.
**Date:** 2026-12-31

## Context

`backup.sh` saved once a day and kept 14 days (ADR-0165). A drill proves each backup, and the heartbeat needs the newest to pass it (ADR-0214). The north-star limit allowed 24 hours of lost board changes.

## Options

1. Every hour, with a drill on every backup. Chosen.
2. Every 15 minutes. Rejected, because the drill of each backup would then take a large share of the time, and Azure would hold 96 copies a day.
3. Every hour, with a drill on a sample. Rejected, because the heartbeat and `restore.sh` rely on a record for each backup.
4. Continuous archiving of the write-ahead log. Rejected, because it needs a second store and a new restore path, and the drill could not prove it.

## Decision

- `BACKUP_INTERVAL_MINUTES`, by default 60. The next backup starts one interval after the last one started.
- Every backup gets its drill, with a limit of one interval. A failed drill waits for the next interval. A failed save tries again after 10 minutes.
- Retention: every backup for `BACKUP_KEEP_HOURS`, by default 48. Older backups keep the first of each UTC day, until `BACKUP_KEEP_DAYS`, by default 14. The server holds at most 62 backups.
- `offsite.sh` copies every backup to Azure, which keeps each copy for 30 days.
- The heartbeat stops when the newest backup is older than the interval plus 60 minutes.
- The north-star limit becomes: lose at most 1 hour of board changes, and at most 75 minutes after a disk loss. The 15 minutes cover the drill and the five-minute copy round.

## Consequences

- A fault loses at most an hour of work in place of a day.
- Azure holds 24 times more copies, and the server about four times more files than before.
- The drill runs 24 times a day, which costs CPU in proportion to the size of the databases.
