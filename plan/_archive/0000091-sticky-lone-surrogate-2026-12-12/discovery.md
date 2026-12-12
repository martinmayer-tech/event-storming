---
title: "Discovery - 0000091-sticky-lone-surrogate"
summary: "Raw findings before the self-check for the sticky lone surrogate."
---
# Discovery - 0000091-sticky-lone-surrogate

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000090 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #92 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.45`. board-model `0.16.4`.
- `textReason` and `noteReason` in `schema.ts:38` and `:48` accept a lone surrogate.
- Yjs encodes text as UTF-8, so a lone surrogate reaches the canvas as U+FFFD.
- The sticky routes answer from the REST replica, which still holds the lone surrogate.
- A probe (hunt pass 8, `surr.mts`) posted `a\ud800b`. The route answered 201 with `a\ud800b`. `GET` and a Yjs client read `a�b`.
- `parseCanvasJson` checks text and notes the same way, so an import has the same gap.
- ADR-0100 refused lone surrogates in tutorial progress and agent token names for the same reason.
- `agent-api.md:117` says POST answers with the stored sticky.
- Constraining ADRs: ADR-0029 (sticky routes), ADR-0097 (length unit), ADR-0100 (lone surrogates).
- Backlog: empty.
- Repo instructions: none.
