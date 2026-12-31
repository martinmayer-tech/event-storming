---
title: "Feature Brief - Safe server operations"
summary: "An update rolls back on a failed check, a new server rebuilds within a time target, and backups run every hour."
status: "approved"
version: "0.1.0"
---
# Feature Brief - Safe server operations

**Feature ID:** 0000226-sre-safe-ops

## Business Goal

The human's twenty-first goal is to make the live server safe to run. An update must not leave the server broken. A lost server must come back quickly from its settings file and its newest backup. A fault must lose less than a day of board changes.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Update with rollback | As the operator, I want one command that updates the app and goes back to the old version when a check fails, so that a bad release never leaves the server down. | must-have | 1 |
| Rebuild within a target | As the operator, I want one command that rebuilds a new server from the settings file and the newest backup within 60 minutes, so that a lost server costs at most an hour. | must-have | 1 |
| Hourly backups | As a facilitator, I want the server to back up every hour, so that a fault loses at most an hour of my board. | must-have | 1 |

## Scenario Paths

1. Happy path: `update.sh` backs up, moves to the new version, and passes its checks. `rebuild.sh` brings a new server back with the restored boards.
2. First-run path: Azure copies hold no drill records, so `rebuild.sh` drills the backup before it restores it.
3. Error path: a new version fails its checks. `update.sh` puts the old commit back, checks it, and ends with code 6.
4. Cross-session continuity: `update.sh` writes `last-update.txt` with the old commit and the backup name.
