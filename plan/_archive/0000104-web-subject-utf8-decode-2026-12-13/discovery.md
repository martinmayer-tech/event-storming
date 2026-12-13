---
title: "Discovery - 0000104-web-subject-utf8-decode"
summary: "Raw findings before the self-check for the web subject decode."
---
# Discovery - 0000104-web-subject-utf8-decode

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000103 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #105 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.58`. canvas-web `0.24.30`.
- `subjectFromToken` in `localStore.ts:79` runs `JSON.parse(atob(...))`. `atob` gives one character per byte, so UTF-8 text decodes as Latin-1.
- A probe (hunt pass 10, `subject.mts`) gave "jösé" as "jÃ¶sÃ©" and "用户-42" as "ç¨æ·-42".
- A subject of 200 "é" decoded to 400 characters, so the 255 cap returned null.
- `main.tsx:60` keys the local copy database with that subject.
- The sync server reads `sub` as UTF-8 and caps it at 255 UTF-16 units (`auth.ts:89`).
- The canvas-web contracts say the database name holds the `sub` claim (`interface-contract.md:406`, `data-contract.md:27`).
- Backlog: empty.
- Repo instructions: none.
