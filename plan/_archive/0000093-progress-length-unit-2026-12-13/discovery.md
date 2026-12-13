---
title: "Discovery - 0000093-progress-length-unit"
summary: "Raw findings before the self-check for the progress length unit."
---
# Discovery - 0000093-progress-length-unit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000092 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #94 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.47`. sync-server `0.18.18`.
- `isProgressRecord` in `tutorialProgress.ts:71` and `:79` counts the step id and each event name in UTF-16 code units.
- The OpenAPI `TutorialProgress` schema gives `maxLength` 64 and 32. JSON Schema counts `maxLength` in code points.
- A probe (hunt pass 8, `progress.mts`) sent a step id of 40 emoji and an event name of 20 emoji. Both fit the schema, and both got 400 `invalid-body`.
- The interface contract says "characters" and names no unit.
- History excerpts and chat text count code points (ADR-0079).
- canvas-web step ids and event names are short ASCII names, so neither count changes what canvas-web sends.
- Constraining ADRs: ADR-0044 (record format), ADR-0045 (progress routes), ADR-0079 (chat code points), ADR-0097 (sticky UTF-16 unit).
- Backlog: empty.
- Repo instructions: none.
