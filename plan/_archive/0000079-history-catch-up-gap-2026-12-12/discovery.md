---
title: "Discovery - 0000079-history-catch-up-gap"
summary: "Raw findings before the self-check for the History catch-up gap."
---
# Discovery - 0000079-history-catch-up-gap

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000078 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #80 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.33`. canvas-web `0.24.26`.
- A jsdom probe (hunt pass 5, `histgap.mts`) showed 3 rows, then added 60 entries during an outage.
- After the catch-up, the panel showed 53 rows. Entries "during 1" to "during 10" were missing, with no **Load older** button.
- Cause: the catch-up (`HistoryPanel.tsx:123`) reads only the newest 50 entries. Nothing reads the entries between that page and the newest shown row.
- **Load older** keeps the cursor of the oldest shown row, so it never reaches the gap.
- An empty panel has the same gap: the catch-up never sets the **Load older** cursor.
- Constraining ADRs: ADR-0070 (catch-up), ADR-0093 (upsert in id order).
- Backlog: empty.
- Repo instructions: none.
