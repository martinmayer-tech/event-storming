---
title: "Security Report - 0000004-persistence-export"
summary: "Security review of PostgreSQL persistence, JSON export and import, and the Compose stack."
---
# Security Report - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** sync-server, board-model, canvas-web, e2e, CI workflow, Docker Compose
**Review Scope:** the whole feature, `git diff origin/main...HEAD -- src docker-compose.yml .github`

No critical or high finding exists. The agent rated each doubtful case upward and found three medium findings. A large import fails to sync (S-001). The server accepts unbounded unvalidated writes (S-002). The Compose file falls back to a default database password (S-003). SQL parameterisation, the migration loader, the JSON parser, and the network surface hold up.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | config | board-model, sync-server | `importCanvas` writes all stickies in one transaction (`src/board-model/src/canvasJson.ts:158-168`). The server limits one message to 1 MiB (`src/sync-server/src/index.ts:23,48`). A measured Yjs update for 10,000 short stickies holds 2,219,339 bytes. The server closes the socket, the provider resends, and the import never syncs. The status message still reports success. About 4,700 stickies reach the limit. | Chunk the import into several transactions under 512 KiB, or lower `MAX_IMPORT_STICKIES`. Raise `maxPayload` only with a matching server cap. | mitigated: `importCanvas` writes batches of 250 stickies (`IMPORT_BATCH_SIZE` in `src/board-model/src/canvasJson.ts`). A worst-case file of 10,000 stickies emits 40 updates under 1 MiB, and `src/sync-server/test/import-sync.test.ts` delivers all 10,000 to a second client. |
| S-002 | medium | auth | sync-server | The server applies no update validation and no authentication. Any client that reaches port 1234 can write any content that fits in 1 MiB, in unlimited messages, to unlimited valid canvas ids (`index.ts:49-61`). Each canvas adds a row (`src/sync-server/src/storage.ts:60-65`), so disk use grows without bound. `parseCanvasJson` checks only the import path (`canvasJson.ts:118-149`). The Compose file binds the port to loopback (`docker-compose.yml:25`). | Add per-canvas size and canvas count limits and access control (roadmap row 0000005 and backlog 0000013). Keep the loopback bind until then. | not mitigated |
| S-003 | medium | config | Compose | The Compose file falls back to the password `eventstorming` when `POSTGRES_PASSWORD` is unset (`docker-compose.yml:7,23`). The `pgdata` volume keeps that password even after a later change. Postgres publishes no host port (`docker-compose.yml:2-16`), which limits reach to the Compose network. | Require `POSTGRES_PASSWORD` outside local development, using `${POSTGRES_PASSWORD:?set a password}` in a production overlay. | partly mitigated |
| S-004 | low | data-exposure | sync-server | `query` logs the error code only (`storage.ts:42-43`) and rethrows the full error (`storage.ts:44`). Hocuspocus then prints the whole error object with `console.error` (`@hocuspocus/server` store hook, line 1718). A test with a refused connection and an invalid URL showed no password in the message or fields. A future driver version may add connection data. | Catch the error in `store` and `fetch`, then rethrow a sanitised error holding the code. | partly mitigated |
| S-005 | low | data-exposure | sync-server | `shutdown` logs `String(error)` on a failed stop (`src/sync-server/src/main.ts:37`). The pool close error holds no connection string today. The start path logs the code only (`main.ts:20-23`). | Log the code only, as the start path does. | partly mitigated |
| S-006 | low | config | sync-server | `applyMigrations` waits for the advisory lock with no timeout (`src/sync-server/src/migrate.ts:20`). A rollback failure replaces the original error (`migrate.ts:39`). A failed unlock still releases the client to the pool (`migrate.ts:46-49`). The lock key is fixed and could collide with another application on the same database. | Set a `lock_timeout`, destroy the client when unlock fails, and keep the original error when rollback fails. | partly mitigated |
| S-007 | low | config | sync-server | The pool sets no `max`, `statement_timeout`, or `connectionTimeoutMillis` (`storage.ts:28`). The driver sends plain text unless `DATABASE_URL` holds `sslmode`. Compose traffic stays on the internal network. | Set pool limits and timeouts. Document `sslmode=require` for any remote database. | not mitigated |
| S-008 | low | injection | board-model | The parser accepts any finite coordinate, so `1e308` passes (`canvasJson.ts:94-98`). It accepts any finite `createdAt`. Culling hides far stickies, but the offset clamp holds only for the view. | Clamp `x` and `y` to a bounded range, for example ±1e7, and bound `createdAt`. | not mitigated |
| S-009 | low | config | canvas-web | The page renders one DOM item per sticky (`src/canvas-web/src/CanvasPage.tsx:141-146`). The parse runs on the main thread (`src/canvas-web/src/CanvasJsonControls.tsx:58`). An import of 10,000 stickies freezes the tab for a moment. | Virtualise the list or parse in a worker. | not mitigated |
| S-010 | low | config | sync-server | The store debounce is 500 ms with a 2,000 ms cap (`index.ts:43`). A write storm on one canvas causes at most one full-state write per 2 s. Many canvases cause many writes, limited only by the default 10-client pool. | Accept for now. Revisit with S-002 limits. | accepted |
| S-011 | low | config | Compose, CI | The Compose database image uses the tag `postgres:16-alpine` (`docker-compose.yml:3`). The CI service uses `postgres:16` (`ci.yml:21`). Neither pins a digest. | Pin digests when the deployment target exists. | accepted |
| S-012 | informational | config | CI | The CI database password `ci` appears in plain text (`ci.yml:23-25,48`). The database lives only on the runner and holds test data. | none | accepted |
| S-013 | informational | injection | sync-server | Every query uses bound parameters (`storage.ts:52,62`, `migrate.ts:20,36,46`). The only raw SQL is the migration file text (`migrate.ts:32-35`). The table also checks the canvas id with a constraint (`src/sync-server/migrations/001_canvas_documents.sql:2`). | none | mitigated |
| S-014 | informational | injection | board-model | `parseCanvasJson` reads six named fields and builds a fresh object (`canvasJson.ts:80,100,140-148`). A `__proto__` or `constructor` key in the file stays inert. Sticky maps come from `Object.entries` of that fresh object (`canvasJson.ts:165`). Deep nesting raises an error that the `try` converts to a message (`canvasJson.ts:110-114`). | none | mitigated |
| S-015 | informational | injection | board-model, canvas-web | The size check runs twice. The control compares `file.size` bytes to the 5 MiB limit (`CanvasJsonControls.tsx:52`). The parser compares string length (`canvasJson.ts:107`). Characters never outnumber bytes, so the pair holds. Text length (500), kind, uuid, and the 10,000 count are checked (`canvasJson.ts:81-98,136`). Existing ids are skipped, so an import never overwrites (`canvasJson.ts:161-164`). | none | mitigated |
| S-016 | informational | injection | canvas-web | Imported text renders through React text nodes (`CanvasPage.tsx:141-146`) and Pixi `Text` (`src/canvas-web/src/StickyScene.tsx:157`). No `innerHTML` use exists. Import errors show fixed strings (`CanvasJsonControls.tsx:67-70`). | none | mitigated |
| S-017 | informational | path-traversal | sync-server | The migration directory derives from `import.meta.url` (`storage.ts:18`). Only names matching `^\d{3}_[\w-]+\.sql$` load (`migrate.ts:8,15`). No user input reaches a path. The export file name uses the validated canvas id (`CanvasJsonControls.tsx:39`). | none | mitigated |
| S-018 | informational | data-exposure | sync-server | Logs hold the canvas id, byte counts, and socket ids, never sticky text (`storage.ts:56,66`, `index.ts:51-57,63,66`). The rejected-id log truncates input to 64 characters. | none | mitigated |
| S-019 | informational | config | Compose, CI | Postgres publishes no port (`docker-compose.yml:2-16`). The sync server and web app bind to `127.0.0.1` (`docker-compose.yml:25,36`). The image runs as `USER node` (`src/sync-server/Dockerfile`). The workflow keeps `contents: read`, pins action SHAs, and sets `persist-credentials: false` (`ci.yml:8,34-36`). | none | mitigated |
| S-020 | informational | injection | e2e | `persist-check.ts` accepts only `^[a-z0-9-]{1,64}$` text (`src/e2e/scripts/persist-check.ts:9,25`). The workflow passes `GITHUB_RUN_ID`, a number, through a shell variable (`ci.yml:120-121`). | none | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile at HEAD | none (`pnpm audit --audit-level high` exits 0 with "No known vulnerabilities found") | none | none |
| `pg` | 8.23.1 | none | none | none |
| `@hocuspocus/extension-database` | 4.10.0 | none | none | none |
| `@types/pg` (dev) | 8.23.1 | none | none | none |

Both new runtime dependencies pin exact versions (`src/sync-server/package.json`). CI repeats the audit (`ci.yml:49`).

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Disk exhaustion by canvas flood | Scripted client creates many canvas ids | sync-server | medium | medium | Loopback bind, 1 MiB message cap, id pattern | No per-canvas or total limit (S-002) |
| Oversized import never syncs | A valid file with thousands of stickies | board-model, sync-server | medium | medium | 10,000 count cap, 5 MiB file cap | Update exceeds the 1 MiB socket cap (S-001) |
| Crafted JSON corrupts a canvas | Hostile export file | board-model | medium | low | Whole-file validation, fresh object, skip on id clash | Server accepts raw updates from any client (S-002) |
| Credential leak through logs | Failed query or connection | sync-server | low | high | Code-only logging in own code | Hocuspocus prints the raw error (S-004) |
| Known database password | Default Compose value on a shared network | Compose | low | high | No published Postgres port | Fallback password remains (S-003) |
| Two instances race on migration | Simultaneous start | sync-server | low | medium | Advisory lock, transactional files | No lock timeout (S-006) |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Crash loses up to 2 s of edits | Mitigated in code. The debounce is 500 ms with a 2,000 ms cap (`index.ts:43`). Open until a test proves the client resend. |
| R-002 Shutdown exits before stores finish | Mitigated in code. `main.ts:30-40` awaits `stop()`, and `index.ts:90-94` destroys the server before the pool. A store error at shutdown still drops that canvas (Hocuspocus logs it). |
| R-003 CI database adds a failure point | Mitigated. The service has a health check (`ci.yml:28-32`). Outside CI the suite skips with a notice (`src/sync-server/test/pg.ts:10-12`). |
| R-004 Crafted JSON writes bad data | Partly mitigated. The import path validates every field before any write (`canvasJson.ts:118-149`). The server does not validate updates (S-002). Stays open. |
| R-005 Connection string in a log | Mitigated in own code (`storage.ts:42-43`, `main.ts:21-23`). Hocuspocus prints raw errors (S-004). No password appeared in the tested errors. |
| R-006 Concurrent migrations | Mitigated. `pg_advisory_lock` wraps the run (`migrate.ts:20,46`). The lock has no timeout (S-006). |
| R-007 Storage tests skip locally | Mitigated. `pg.ts:6-8` throws when `CI` is set and the test database is missing. |
| R-008 Personal data may persist | Accepted. No log holds sticky text (S-018). |
| R-009 Large full state slows each store | Not mitigated. The 1 MB assumption fails. 10,000 short stickies measure 2.2 MB (S-001). 2,000 stickies with 500-character text exceed 1 MiB. |

## Recommendations

Ordered by priority:

1. Chunk the import below the 1 MiB socket limit, and confirm sync before reporting success (S-001, R-009).
2. Add per-canvas size limits, a canvas count limit, and server-side update validation before any non-loopback exposure (S-002, R-004).
3. Require `POSTGRES_PASSWORD` in any deployment, and never reuse the volume default (S-003).
4. Sanitise errors thrown from `fetch` and `store` so Hocuspocus never prints the raw driver error (S-004, S-005).
5. Add a lock timeout, pool limits, and TLS guidance (S-006, S-007).
6. Bound imported coordinates and timestamps (S-008).

No critical or high finding is open.
