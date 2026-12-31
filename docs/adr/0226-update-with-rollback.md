---
title: "ADR 0226: An update script that rolls back on a failed check"
summary: "update.sh backs up, moves to the new commit, and checks it. A failed check moves back to the old commit and restores the backup only when the schema changed. It never touches the proximity service."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0226 - An update script that rolls back on a failed check

**Decided by:** agent. The human set the twenty-first goal on 2026-12-30: an update that fails its checks returns the server to the version it ran before. The agent chose the design.
**Date:** 2026-12-31

## Context

"Update the app" in `deploy/server/README.md` is a list of manual steps. An undo is manual too: restore the backup and check out the old commit. A failed update leaves the server down until a person notices. The proximity service updates first from its own guide, and an older app works with a newer service of the same major version (ADR-0220).

## Options

1. A script that checks and rolls back the code, and restores data only when the schema changed. Chosen.
2. A script that always restores the backup on a rollback. Rejected, because it loses edits made between the backup and the update even when the data needs nothing.
3. Blue and green stacks side by side. Rejected, because one small server lacks the memory for two Keycloaks, and both stacks would share the databases.

## Decision

- `deploy/server/update.sh [ref]` fetches, then resolves `ref`, by default `origin/main`.
- It refuses, with code 2 and no change, when:
  - a tracked file has changed
  - the target is not a descendant of the running commit
  - the proximity check of the target fails while voice and chat are on
  - the backup fails, or its drill fails
- It notes the running commit, the backup, and the count of `schema_migrations` rows. It writes them to `last-update.txt` beside the settings file.
- It moves the checkout with `git reset --keep`, which keeps the branch and refuses to lose local changes.
- The checks:
  - `compose.sh up -d --build --wait` succeeds, so every health check passes
  - `GET /api/v1/version`, asked inside the sync server, names the target commit
  - `offsite.sh check` reaches every public address through the proxy and its certificate, and the proximity service when it is on
- A failed check moves back to the old commit and builds it. If the count of migrations changed, `restore.sh` puts back the backup, which also starts a new restore epoch (ADR-0214). Then every service starts, and the checks run again with the old commit.
- The rollback runs `compose.sh` with `PROXIMITY_CHECK=skip`, and never enters `/srv/proximity`. It reports the proximity check as a warning.
- Exit codes: 0 updated, 2 refused, 6 rolled back, 7 the rollback failed. The record names each result.

Oldest shell: dash 0.5.11 and BusyBox ash 1.36.

## Consequences

- A bad release brings the old version back within minutes, with no person at the keyboard.
- The schema rule keeps every edit when the release changed no table. A release that changed tables and then failed loses the edits since the backup, which spans only the update.
- The checkout stays on its branch, so `git pull` still works after a rollback.
- A release that passes its checks and fails later still needs the manual undo of the guide.
