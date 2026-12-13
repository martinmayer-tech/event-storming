---
title: "Discovery - 0000108-email-subject-code-points"
summary: "Raw findings before the self-check for the email and subject length unit."
---
# Discovery - 0000108-email-subject-code-points

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000107 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #109 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.62`. sync-server `0.18.23`. canvas-web `0.24.31`.
- The invite route (`api.ts:192`), the member route (`api.ts:197`), `verifiedEmail` (`access.ts:90`), and the token verifier (`auth.ts:50`) compare `.length` with 254 or 255. `.length` counts UTF-16 units.
- `openapi.yaml:919-927` gives Email `maxLength: 254` and Subject `maxLength: 255`. JSON Schema counts code points (ADR-0109).
- The database checks `char_length(email) <= 254`, which counts code points (`002_canvas_access.sql:11,19`).
- A probe (hunt pass 11, `emailunit.mts`) sent an email of 135 code points and 265 units. The invite got 400 `invalid-email`.
- A member path of 200 code points got 400 `invalid-subject`. 200 ASCII letters got 404 `member-not-found`.
- canvas-web `subjectFromToken` (`localStore.ts:85`) caps a subject at 255 UTF-16 units to match the server (ADR-0120).
- The 0000083 test sends an email of 254 code points that grows to 264 once lower-cased. It still fails under a code point count.
- Backlog: empty.
- Repo instructions: none.
