# Changelog (0000208-backup-restore-drill, 30 Dec 2026)

**Feature:** Daily backups you can trust
**Version:** 0.57.0
**PR:** [#246](https://github.com/martinmayer-tech/event-storming/pull/246)

## What changed

- After each daily backup, a drill restores both dumps into a scratch PostgreSQL server in the backup container and checks them (ADR-0214).
- The drill checks the migrations and the realm, and loads every canvas with Yjs. It writes its result beside the backup.
- The heartbeat needs the newest backup to pass its drill. With Azure on, both copies must exist, and a missing copy goes out again.
- A restore writes a fresh restore epoch. The sync server refuses a page that names an older one, before any of its old board arrives.
- That page deletes its local copy and reloads, so open tabs no longer undo a restore. After the reload, a notice says the board came from a backup and recent edits may be gone.
- `deploy/server/README.md` and its checklist describe the drill and the restore.

## Why

Daily backups existed, but nothing proved that they restore. The north star now limits lost board changes to 24 hours.

## Deviations

- One epoch covers the whole database, because a restore puts back every canvas.
- The drill restores into an empty server, so it can't find a backup that fails on a newer schema.

## Validation results

- `drill.test.ts`, `offsite.test.ts`, both `restore-epoch.test.ts` files, and `restored-notice.test.tsx` pass in the totals of the 0000152 changelog.
- A local Playwright run showed the notice after a reload with the flag set. It goes on the next load.

## Skipped phases

None
