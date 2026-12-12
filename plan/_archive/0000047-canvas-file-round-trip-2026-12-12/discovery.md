---
title: "Discovery - 0000047-canvas-file-round-trip"
summary: "Raw findings before the self-check for the canvas file round trip."
---
# Discovery - 0000047-canvas-file-round-trip

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000046 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `3996125` after PR #48 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.4`, under `max-component-version`. `canvas-web` is at `0.24.4`.
- `handleExport` in `CanvasJsonControls.tsx` clicks a detached link, then revokes the object URL in the same task.
- Firefox and Safari can start the download after the click returns. A revoked URL then gives an empty or failed download.
- Some browsers ignore a click on a link outside the document.
- Import compares `file.size`, in bytes, with `MAX_CANVAS_FILE_CHARS`, a count of UTF-16 code units.
- A file of non-Latin text under the character limit can exceed 5 MiB in bytes. Import then refuses a file that export wrote.
- UTF-8 takes at most 3 bytes per UTF-16 code unit, so 3 × the character limit bounds a valid file.
- `parseCanvasJson` checks the character count after the read.
- Tests: `src/canvas-web/test/canvas-json-controls.test.tsx` mocks `createObjectURL` and the link click.
- Constraining ADRs: ADR-0012 (canvas JSON format).
- Backlog: empty.
- Repo instructions: none.
