---
title: "Verification Report - 0000004-persistence-export"
summary: "Each acceptance criterion, verified by running the software."
---
# Verification Report - 0000004-persistence-export

## What ran

- A fresh PostgreSQL 16 database held the data. The agent created it for this run and dropped it afterwards.
- `tsx src/main.ts` started the sync server on port 1260 with a `DATABASE_URL` for that database. The agent ran it directly, because Docker builds cannot reach npm.
- Vite served `canvas-web` on port 5190 with `VITE_SYNC_URL` pointing at the sync server.
- Playwright scripts drove Chromium. They clicked buttons, typed into forms, pressed keys, captured downloads, and set files on the import input.
- A `tsx` script called `seedCanvas` from `src/e2e/perf/seed.ts` to write 2,000 stickies while a browser held the canvas.
- `psql` queries read `canvas_documents` and `schema_migrations`.
- Three extra server starts covered an unreachable database, a missing `DATABASE_URL`, and `SYNC_STORAGE=memory`.
- The agent stopped the sync server and Vite by the recorded PIDs and dropped the database.

## Results

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 restart keeps every sticky | Seed script, SIGTERM, restart, new browser | verified | A page held the canvas. `seedCanvas` wrote 2,000 stickies and the page listed 2,000. The agent then added 1 sticky in the UI and sent SIGTERM at once. The server exited and the row held 440,115 bytes. After a restart, a new browser listed 2,001 stickies, including the late one. An export showed 2,001 finite x and y pairs. The sticky "Order placed 1" sat at (40, 40) as seeded. |
| REQ-001 AC-2 row changes within 2 s | UI add, `psql` polling | verified | The first add created the row after 231 ms. A second add changed `updated_at` after 544 ms. Three UI adds produced 3 `canvas-stored` events for that canvas. |
| REQ-001 AC-3 migrations run once | Server start, `psql` | verified | The first start logged `migrations-applied` with `001_canvas_documents`. Every later start logged an empty `versions` list. `schema_migrations` held 1 row. |
| REQ-001 AC-3 unreachable database logs `storage-unavailable` | Start with a refused database | verified | The server exited with code 1 and wrote `storage-unavailable` with code ECONNREFUSED to stderr. The line held no user name, host, or URL. The first run named `storage-error` in the criterion. ADR-0011 names `storage-unavailable`, so the criterion now matches the design. |
| REQ-001 missing `DATABASE_URL` | Start without the variable | verified | Exit code 1. Stderr held `{"event":"storage-unavailable","reason":"DATABASE_URL is not set"}`. |
| REQ-001 `SYNC_STORAGE=memory` | Start without the URL, with the flag | verified | The server stayed up until `timeout` stopped it. Stdout held `{"event":"listening","port":1261,"storage":"memory"}`. |
| REQ-002 AC-1 canvas kept when empty | Browser reopen | verified | Canvas `alpha` got 3 stickies and `beta` got 2. The agent closed the browser and waited 1 s. Both rows existed (619 and 414 bytes). A new browser listed all 3 stickies of `alpha` with their text. |
| REQ-002 AC-2 canvases stay isolated | Browser reopen | verified | The new browser listed only "A one", "A two", and "A three" on `alpha`. It listed only "B one" and "B two" on `beta`. |
| REQ-003 AC-1 export lists every sticky in order | Export JSON click, file check | verified | Canvas `workshop-1` held a domain event, a command, and an actor. The file listed 3 stickies in the same order as the on-screen list. Each held `id`, `kind`, `text`, `x`, `y`, and `createdAt`. The file used a 2-space indent. |
| REQ-003 AC-2 button downloads a named file | Export JSON click, download capture | verified | The download was named `workshop-1.json`. The Blob type read `application/json`. The file held `format` "eventstorming-canvas", `version` 1, `canvasId`, and an ISO `exportedAt`. |
| REQ-003 AC-3 empty canvas exports an empty list | Export JSON click on a new canvas | verified | The download was `empty-one.json`. It held `"stickies": []`. |
| REQ-003 keyboard | Tab and Enter, then Space | verified | Five Tab presses from the text field reached **Export JSON**. Enter started a download of `workshop-1.json`. Space started a second one. |
| REQ-004 AC-1 valid file merges and syncs | Two browser contexts, file import | verified | Both clients showed 1 sticky. The first client imported a file with 2 other stickies. The status read "Imported 2 stickies. Skipped 0." Both clients then listed the same 3 stickies. |
| REQ-004 AC-2 repeat import adds nothing and keeps edits | Edit, then repeat import | verified | The agent edited the text of an imported sticky to "Edited text". The same file then gave "Imported 0 stickies. Skipped 2." Both clients still showed the edited text and 3 stickies. |
| REQ-004 AC-3 invalid file shows an alert and changes nothing | 11 broken files on a canvas with 2 stickies | verified | Each file gave an alert starting "Import failed: ". The cases were not JSON, wrong version, wrong format, duplicate id, unknown kind, invalid id, 501-character text, string x, negative createdAt, a missing field, and a file over 5 MB. The canvas kept the same 2 stickies every time. |
| REQ-004 keyboard | Tab, then Enter on **Import JSON** | verified | Tab from **Export JSON** moved focus to **Import JSON**. Enter opened the file chooser. The input accepts `.json,application/json`. A file chosen there gave "Imported 0 stickies. Skipped 2." |

## Extra observations

- The missing-field file gave the reason "canvasId is not a valid canvas identifier". The reason is accurate but not specific to the omitted field.
- The seed script needed an `.mts` extension to run under `tsx` because of top-level await. This affects only the verification script.
- The agent sent SIGTERM once before the seed script worked. That start-up gap did not affect any result.

## Rework after the security review

The security review found that a 10,000-sticky import exceeded the 1 MiB server message cap (S-001). Import now writes batches of 250 stickies. `src/sync-server/test/import-sync.test.ts` ran a real server and two clients. The second client received all 10,000 stickies.
