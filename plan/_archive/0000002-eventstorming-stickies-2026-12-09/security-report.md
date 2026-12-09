---
title: "Security Report - 0000002-eventstorming-stickies"
summary: "Security review of sticky kinds, editing, moving, and deleting."
---
# Security Report - EventStorming stickies

**Feature:** 0000002-eventstorming-stickies
**Version:** 0.2.0

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** board-model, sync-server, canvas-web
**Review Scope:** changes since 0.1.0

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | injection | sync-server | The server stores any Yjs update, so a modified client can write any `kind`, text, or coordinate | Backlog 0000013 adds server-side schema checks | open |
| S-002 | low | injection | board-model | `updateSticky` takes a kind, text, and coordinates from the edit form | `src/board-model/src/index.ts:57` rejects an unknown kind. Line 66 rejects a coordinate that is not finite. Both throw `RangeError` and write nothing. | mitigated |
| S-003 | low | injection | canvas-web | A document from a modified client holds an unknown kind | `src/canvas-web/src/stickyStyles.ts:81` falls back to the domain-event style. `src/board-model/src/index.ts:142` reads it as `domain-event`. | mitigated |
| S-004 | low | injection | canvas-web | The edit form parses X and Y from text fields | `src/canvas-web/src/StickyEditForm.tsx:21` accepts finite numbers only and disables Save otherwise | mitigated |
| S-005 | informational | injection | canvas-web | Kind names and sticky text reach the DOM and the canvas | React escapes text, and PixiJS draws glyphs. The source holds no `innerHTML`, `eval`, or `dangerouslySetInnerHTML`. | mitigated |
| S-006 | medium | auth | sync-server | Any client that reaches port 1234 can edit or delete any sticky on any canvas | Compose binds ports to 127.0.0.1. Row 0000005 adds sign-in. Backlog 0000012 adds the origin allowlist. | open |

No change touches credentials, file paths, or server responses.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile, unchanged since 0.1.0 | none (`pnpm audit --audit-level high`) | none | none |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 drag floods updates | Mitigated. A real 10-step drag sent 1 frame. |
| R-003 unknown kind | Accepted. S-003 covers the client fallback. |
| R-005 save after a delete | Mitigated. `updateSticky` returns `false` for a missing id. |

## Recommendations

1. Validate document updates on the server (backlog 0000013).
2. Add sign-in and per-canvas access control (row 0000005).
3. Add the origin allowlist (backlog 0000012).

No critical or high finding is open.
