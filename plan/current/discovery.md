---
title: "Discovery - 0000019-sticky-body-cap"
summary: "Raw findings for the sticky body cap that refuses a valid sticky sent as escaped JSON."
---
# Discovery - 0000019-sticky-body-cap

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000018-bounded-history-writes-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`a7d9582`) after PR #16 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.12.0`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0021 (agent REST API) and 0024 (phases and technology notes).
- Backlog 0000019 is this row. Backlog 0000020 serves row 17, so it stays.
- `readJsonBody` in `src/sync-server/src/api.ts:197` caps every JSON body at `MAX_BODY_BYTES`, 4,096 bytes.
- `readStickyBody` in `src/sync-server/src/canvasApi.ts:251` serves `POST /stickies` and `PATCH /stickies/{stickyId}` through `readJsonBody`.
- `board-model` caps text and note at 500 UTF-16 code units each (`MAX_STICKY_TEXT_LENGTH`, `MAX_STICKY_NOTE_LENGTH`).
- JSON escapes one code unit as at most 6 bytes (`\uXXXX`). Full text and a full note then take 6,000 bytes before keys, kind, and coordinates.
- `docs/agent-api.md`, `src/sync-server/docs/openapi.yaml`, and `src/sync-server/docs/interface-contract.md` state 4,096 bytes for a sticky body.

## Light self-check

- Expected behaviour: `POST /stickies` and `PATCH /stickies/{stickyId}` accept bodies up to 8,192 bytes. Every other JSON route keeps 4,096 bytes.
- Acceptance check: a sticky with 500 characters of text and 500 of note, all escaped as `\uXXXX`, posts and patches with 201 and 200. A sticky body over 8,192 bytes gets 400 `body-too-large`. A token body over 4,096 bytes still gets 400.
- Version bump: minor, to 0.13.0. The agent API accepts larger sticky bodies.
