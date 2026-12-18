---
title: "Discovery - 0000130-events-stop-late-upgrade"
summary: "Raw findings before the self-check for events stop with a late upgrade."
---
# Discovery - 0000130-events-stop-late-upgrade

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000129 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #130 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.81`. sync-server `0.18.28`.
- The ninth-goal code review found the defect. Probe `stop-race2.ts`: one stream is open, a second upgrade waits on auth, and `stop()` starts. Then auth resolves.
- `stop()` did not resolve within 3 s, and the late client stayed open.
- `src/sync-server/src/events.ts:478` checks `stopped` only before the `admit` await.
- Backlog: empty.
- Repo instructions: none.
