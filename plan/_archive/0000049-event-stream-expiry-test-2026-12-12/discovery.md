---
title: "Discovery - 0000049-event-stream-expiry-test"
summary: "Raw findings before the self-check for the event stream expiry test."
---
# Discovery - 0000049-event-stream-expiry-test

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000048 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `7ce7ed3` after PR #50 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.5`. `sync-server` is at `0.18.3`.
- `src/sync-server/test/events.test.ts:446` signs a token with `expiresIn: 1`.
- `signWith` in `test/tokens.ts` sets `exp` to the whole second of signing plus `expiresIn`. A 1-second token holds from 0 to 1,000 ms of life.
- Near the end of a clock second, the token expires before the stream opens. The server then answers 401, and the test fails.
- The 0000046 baseline failed this test once with "refused with 401".
- Other short tokens: `sync-server.test.ts:215` uses 2 s, and `offline.test.ts:269` uses 3 s with a 1,000 ms renewal margin. Both keep at least 1 s.
- Constraining ADRs: ADR-0016 (no clock tolerance on `exp`).
- Backlog: empty.
- Repo instructions: none.
