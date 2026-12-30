---
title: "ADR 0214: Daily backups you can trust"
summary: "A restore drill proves each daily backup in a scratch server, the heartbeat needs the newest backup to pass it and its Azure copies to exist, and a restore epoch stops pages from before a restore sending their old board back."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0214 - Daily backups you can trust

**Decided by:** agent. The human added bundle 8 to the twentieth goal on 2026-12-30: prove the daily backups and meet the limit of 24 hours lost. The agent chose the design.
**Date:** 2026-12-30

## Context

The server saves both databases once a day and keeps 14 days (ADR-0165). With Azure on, it also copies each backup there, encrypted (ADR-0167). A heartbeat tells an outside monitor that all is well.

Nothing proved that a backup restores. A dump can be complete and still fail on restore, for example after a disk fault. The heartbeat counted a backup as good when both files existed. With Azure on, it also needed a local note that the copies went out, so it never checked that they were still there.

A restore had a second gap. A browser that still holds a canvas sends its copy back when it reconnects. Yjs merges that copy into the restored board, so the restore comes undone. The guide asked people to close every canvas first. That was not enough, because each browser also keeps a local copy in IndexedDB (ADR-0017). A page opened days later sent the old board back too.

## Decision

### The restore drill

- `deploy/server/drill.sh` restores both dumps of a backup into a scratch PostgreSQL server and checks them. `backup.sh` runs it after each save, with a limit of one hour.
- The scratch server runs inside the `backup` container, as the image's `postgres` user, on a socket in a temporary folder. It opens no TCP port, and the app's databases never take part. It goes away after each drill.
- The restore uses `--exit-on-error` and `--single-transaction`, as a real restore does. It also uses `--no-owner` and `--no-acl`, because the scratch server has none of the app's roles.
- The checks:
  - The canvas dump holds a non-empty `schema_migrations` table and a `canvas_documents` table.
  - `check-canvases.mjs` loads every canvas state into a Yjs document. A state that is empty, not Yjs, or that misses parts it refers to fails the drill, which names the canvas.
  - The checker loaded as many canvases as the dump holds.
  - The identity dump holds the `eventstorming` realm.
- The drill writes `<backup>-drill.txt` beside the dumps. It holds `result=passed` with the counts of migrations, canvases, stickies, and people. A failure holds `result=failed` and the reason. The drill writes the record before the dumps get their final names, so every complete backup has one.
- A backup whose drill failed keeps its files, so a person can study them. `backup.sh now` then ends with 3. The daily loop waits a day as usual, because another backup would not fix the drill and the limit is one backup a day. The heartbeat alerts instead.
- `backup.sh` waits up to 10 minutes at start for the sync server's tables. On a new server the first drill would otherwise fail on an empty database.
- `restore.sh` warns when the backup's drill did not pass, but it still restores. The person may have no better backup.
- The `backup` image adds Node.js and pinned Yjs and lib0 packages to `postgres:16-alpine`. Both packages are MIT. The image keeps the PostgreSQL version of the databases.

### The heartbeat

- `offsite.sh` reads the newest complete backup under 26 hours old. Its drill record must say `result=passed`. An older backup that passed no longer counts when a newer one failed.
- With Azure on, both copies of that backup must be in the container now. Each round lists the container, which costs two small requests every five minutes.
- A copy that is gone from Azure loses its note, so the next round sends it again. A failed listing keeps the notes and only stops the call.

### A restore that stale pages can't undo

- The canvas database holds one restore epoch, in the `restore_epoch` table of migration 012. It starts at `0`.
- `restore.sh` writes a new epoch after both restores, such as `20261230T101500Z-from-20261220T030000Z`. The sync server reads it once at start, and `restore.sh` restarts it.
- The server pushes the epoch to each page after it connects. The page keeps it in memory and in its local copy.
- The page names its epoch in the sync URL on each connection, as `?epoch=`. A page with an empty board names none. A page that holds a board but no epoch, such as one from before this change, names `0`.
- The server refuses a named epoch that is not its own, with the reason `restored`. It refuses in `onConnect`, before Hocuspocus reads any sync message, so none of the old board reaches the server.
- On that refusal the page stops, deletes its local copy, and reloads. The reload opens the restored board.
- People lose the edits they made after the backup. A restore exists to remove those, so the page does not ask.
- Before the reload, the page sets a flag in sessionStorage. The next load of that canvas reads it once and shows a notice under the top bar. The notice says the board came from a backup and recent edits may be gone. The polite live region reads it, and it stays until **Dismiss**.

### Why one epoch for the server

The restore puts back the whole database, not one canvas. One epoch also covers a canvas created after the backup. A page of that canvas would otherwise recreate it from its own copy.

## Alternatives

- **An epoch per canvas.** It would allow a restore of one canvas later. Today no such restore exists, and a canvas missing from the backup would need its own rule.
- **A restore drill into the app's PostgreSQL servers.** It would need no extra tools in the image. It would also load the production servers, and a drill fault could touch the app's data.
- **Checks in SQL only.** PostgreSQL cannot read a Yjs state, so it cannot tell whether a canvas loads.
- **Detect a stale page from its state vector.** A page with offline edits looks the same as a page from before a restore, so the server cannot tell them apart.
- **More frequent backups.** The 24-hour limit stays for this bundle. More frequent backups are a later goal.

## Consequences

- A backup that does not restore stops the heartbeat within a day, and the monitor alerts.
- The drill needs free disk space about the size of both databases for a few minutes each day.
- A person no longer closes their canvases before a restore. Open pages reload after it.
- An old backup from before a migration may still fail to restore onto a newer schema. The drill restores into an empty server, so it cannot find that case.
- The `backup` service now builds an image, so `compose.sh up -d --build` rebuilds it on an update.
