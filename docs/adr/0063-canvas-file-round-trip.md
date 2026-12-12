---
title: "ADR 0063: Canvas file round trip"
summary: "Export keeps its download URL for 40 s, and import bounds a file in bytes by 3 times the character limit."
status: "accepted"
component: "canvas-web"
version: "0.24.5"
---
# ADR-0063 - Canvas file round trip

**Feature:** 0000047-canvas-file-round-trip
**Decided by:** agent
**Date:** 2026-12-12T06:31:37Z

## Context

Export clicks a link outside the document and revokes its object URL in the same task. Firefox and Safari can start the download later, from a revoked URL. Import compares `file.size`, in bytes, with `MAX_CANVAS_FILE_CHARS`, in UTF-16 code units. A file of non-Latin text can pass the character check yet fail the byte check. Import then refuses a file that export wrote.

## Decision

- Export adds the link to the document, clicks it, and removes it. It revokes the object URL 40 s later.
- Import refuses a file before the read only when it holds more than 3 × `MAX_CANVAS_FILE_CHARS` bytes. UTF-8 takes at most 3 bytes per UTF-16 code unit.
- `parseCanvasJson` keeps the 5 MiB character check after the read (ADR-0012).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Revoke on the next task with a zero delay | Frees memory at once | Safari can start the download after the revoke | Too short for every browser |
| Never revoke the URL | Download always works | Each export keeps its blob until the page closes | Leaks memory in a long session |
| Drop the byte check and rely on the character check | One limit only | The page reads any file, however large, into memory | Keeps no bound before the read |

## Consequences

- Every file that export writes within the import limits imports again.
- A file between 5 MiB and 15 MiB in bytes costs one read before the character check decides.

## Related ADRs

- ADR-0012 - related-to
