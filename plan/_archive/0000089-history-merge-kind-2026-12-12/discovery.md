---
title: "Discovery - 0000089-history-merge-kind"
summary: "Raw findings before the self-check for the history merge kind."
---
# Discovery - 0000089-history-merge-kind

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000088 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #90 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.43`. sync-server `0.18.16`.
- `mergeLatest` in both history stores sets `at` and `excerpt` and leaves `sticky_kind` as it stands (`history.ts:112`, `history.ts:211`).
- The queued coalescing takes the later time, kind, and excerpt. The contract says the stored entries match the result with no coalescing (ADR-0028).
- A probe (hunt pass 7, `histkind2.mts`) added a `domain-event` sticky, then changed it to `command` within 5 s. History kept `domain-event`.
- In a second case, two settled updates to `command` and `policy` 300 ms apart left `command` in history.
- The OpenAPI `HistoryEntry` excerpt holds the text after the change. The kind kept the state before it.
- The `canvas_history` table already holds `sticky_kind`. No schema change applies.
- Constraining ADRs: ADR-0023 (history), ADR-0028 (bounded writes), ADR-0088 (merge target).
- Backlog: empty.
- Repo instructions: none.
