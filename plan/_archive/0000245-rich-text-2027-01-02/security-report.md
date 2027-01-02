---
title: "Security report - 0000245-rich-text"
summary: "The security review of rich text, board files, link previews, tables, and pasted lines."
---
# Security report - 0000245-rich-text

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A link preview could reach an internal address | `src/sync-server/src/linkFetch.ts` `checkedAddress`, `once` | High | The guard refuses a host when any answer is private, loopback, or link-local, for IPv4 and IPv6 apart. It pins the socket to the checked address and checks each of at most 3 redirects. It allows ports 80 and 443 only. A loopback page gave a bare card in P3 |
| An upload could run as a page | `src/sync-server/src/canvasApi.ts` `fileHeaders` | High | Every file goes out with `nosniff` and `default-src 'none'; sandbox`. Only a checked image goes inline. Any other file is `application/octet-stream` with an attachment disposition. P3 observed each header |
| A forged image could pass as a picture | `src/sync-server/src/fileTypes.ts` `sniff`, `checkImage` | Medium | The server reads the magic bytes and parses PNG, JPEG, GIF, and WebP. SVG is never an image. HTML as an image got 415 in P3 |
| Photos could carry location data | `src/sync-server/src/fileTypes.ts` `checkImage` | Medium | The server drops EXIF, XMP, and text chunks before it stores an image. `file-types.test.ts` checks it |
| Item text could render as markup or a script link | `src/canvas-web/src/richTextStyle.ts`, `src/board-model/src/richText.ts` | Medium | The board draws PixiJS tagged text with three private tags. Typed `<` gains a zero-width space. Links must be http, https, or mailto, and `openAddress` opens them with `noopener` |
| A preview could carry script or large bodies | `src/sync-server/src/linkFetch.ts` `parsePreview` | Low | The parser keeps text only, decodes entities before it strips tags, and caps each field. Pages stop at 1 MB and images at 2 MB, with `identity` encoding and one 5 second timeout |
| A file name could inject a header or a path | `src/sync-server/src/fileTypes.ts` `cleanFileName`, `contentDisposition` | Low | The name drops control, path, and direction characters. The ASCII fallback replaces quotes and backslashes |
| Uploads could fill the database | `src/sync-server/src/boardFiles.ts` | Low | 10 MB a file, 500 files and 200 MB a canvas, under a per-canvas advisory lock. Uploads use the per-token rate limit |
| Logs could hold a file name or an address | `src/sync-server/src/canvasApi.ts` `addLink` | Low | A failed fetch logs its error code only. No log holds a name or the bytes |

No new dependency. No credential in code or docs. Viewers can read files but can't upload, add links, or paste lines.

## Risk register

- The address guard and the pinned socket mitigate R-001.
- The file headers and the magic-byte check mitigate R-002.
- Tagged runs and the link rule mitigate R-003.
- The caps limit R-004. Backups grow with uploads, so it stays open.
- The 2,048 pixel texture cap mitigates R-005.
- R-006 stays open until the live server updates.
- The metadata strip mitigates R-007.

## Overall risk

Low. Both high findings have mitigations that P3 observed. Before production, update the live server, which runs 0.64.0, with `deploy/server/update.sh`. The sync server then needs outbound HTTPS for link previews.
