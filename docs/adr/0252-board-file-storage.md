---
title: "ADR 0252: Board files in PostgreSQL, with real-type checks and metadata stripping"
summary: "Uploaded images and files live in a canvas_files table, so the hourly pg_dump, the offsite copy, the drill, and the rebuild carry them. The server sniffs types from bytes, strips image metadata, and serves every file with nosniff, a sandbox policy, and never as HTML."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0252 - Board files in PostgreSQL, with real-type checks and metadata stripping

**Feature:** 0000246-images-and-files
**Component:** sync-server
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T11:30:10Z

## Context

Row 0000246 asks that a person pastes or drops an image or a file onto the board, and that everyone sees it. The server must store the bytes. The supervisor asked that the backup and offsite scripts carry stored files, and that the rebuild covers them. The server must check each file's real type, strip image metadata, and never serve an upload as HTML.

The canvas database already holds documents, history, snapshots, and chat. `backup.sh` dumps it every hour, `drill.sh` proves each dump, `offsite.sh` copies the dumps away, and `rebuild.sh` restores them (ADR-0165, ADR-0214, ADR-0226).

## Options for the store

1. **A Docker volume of files.** The backup, drill, offsite, and rebuild scripts would each need a new step. The live server would need a new volume and a `team-setup.sh` run.
2. **A table in the canvas database.** Every existing script carries it with no change. Access, deletion with the canvas, and quotas run in SQL.
3. **An object store such as S3.** It adds a service and credentials, and the stack names none.

## Options for type checks

1. **Trust the `Content-Type` header.** A page could send HTML named as a PNG.
2. **Sniff magic bytes on the server, and re-write images without metadata.** A pure-TypeScript walker over the chunks of each format needs no native library.

## Decision

The agent chose store option 2 and check option 2.

- Migration `014_canvas_files.sql` adds `canvas_files`: file id, canvas id with `on delete cascade`, kind, media type, name, size, width, height, the uploader, the time, and the bytes. It changes no existing table.
- Limits: 10 MB a file, 500 files a canvas, and 200 MB a canvas. One upload at a time per canvas holds a lock while it checks the totals.
- `POST /api/v1/canvases/{canvasId}/files?name=...&kind=image|file` takes the raw bytes. It counts as one write for the rate limit. Viewers can't upload.
- Image types: PNG, JPEG, GIF, and WebP, known by their magic bytes. An image upload of any other type gets 415 `unsupported-type`, so SVG and HTML never count as images.
- The server strips image metadata before it stores the bytes:
  - JPEG keeps the image segments, JFIF, the ICC profile, and Adobe colour data. It drops EXIF, XMP, comments, and other app segments. A photo whose EXIF orientation is not 1 keeps a minimal EXIF block with the orientation alone.
  - PNG keeps the critical chunks and the colour and animation chunks. It drops text, time, EXIF, and unknown chunks.
  - WebP drops the EXIF and XMP chunks and clears their flags.
  - GIF drops comment, plain text, and application blocks, apart from the loop block.
- The server reads each image's width and height from its header and refuses one over 16,384 pixels on a side.
- Any other file keeps its bytes and takes the media type `application/octet-stream`.
- `GET /api/v1/canvases/{canvasId}/files/{fileId}` serves the bytes with:
  - `X-Content-Type-Options: nosniff`
  - `Content-Security-Policy: default-src 'none'; sandbox`
  - `Content-Disposition: attachment` with the cleaned name, or `inline` for a checked image
  - `Cache-Control: private, max-age=31536000, immutable`, as a file never changes
- A name keeps at most 200 code points, with no control, line, path, or direction character.
- The `image` item holds `file` and `name`. The `file` item holds `file`, `name`, and `size`. The page fetches bytes with the bearer token and draws or downloads them from a blob, so no page links to the route.
- A deleted item leaves its file, since undo and snapshots bring the item back. The canvas cascade deletes every file with the canvas.
- No log holds a file name or its bytes.

## Consequences

- Backups, offsite copies, drills, and rebuilds carry every file with no script or setting change.
- A browser never runs an upload as a page, and images lose location and camera data.
- The database grows with uploads, up to 200 MB a canvas, and each dump grows with it.
- A file stays stored while any item, snapshot, or undo step might need it, so removing an item frees no space.
