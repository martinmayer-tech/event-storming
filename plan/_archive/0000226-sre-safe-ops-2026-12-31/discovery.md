---
title: "Discovery - 0000226-sre-safe-ops"
summary: "Raw discovery-pass findings: what the orchestrator knew before coaching began."
---
# Discovery - 0000226-sre-safe-ops

> Created at the start of discovery (P0), before the first coaching question, in every adoption mode.
> Raw findings only. Decisions belong in `design.md`, the Q&A audit trail in `build-log.md`.
> Unreadable signal: say so, and coaching proceeds.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000226-sre-safe-ops, cut from origin/main at 8fab53c0, row 0000225 merged` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.61.1`, policy `max-component-version`. The `e2e` component is at `0.55.0` and owns `deploy/`.
- Prior features: 0000148 added the one-server files in `deploy/server` (ADR-0165). 0000150 added the Azure copies (ADR-0167). 0000208 added the restore drill and the restore epoch (ADR-0214). 0000210 made `compose.sh` refuse an update onto an older network. 0000218 to 0000221 added the joint install with the proximity service and its contract check (ADR-0217, ADR-0220, ADR-0221).
- Constraining ADRs: ADR-0165, ADR-0167, ADR-0214, ADR-0220.
- `deploy/server/README.md` "Update the app" is a manual list: back up, write down the commit, check the proximity service, pull, then `compose.sh up -d --build --wait`. An undo is manual: restore the backup and check out the old commit.
- `backup.sh` saves once a day, runs the drill after each save, and keeps 14 days. A failed drill waits a day. `offsite.sh` copies every `.dump` to Azure and alerts when the newest backup is over 26 hours old.
- Azure keeps each copy for 30 days and deletes it after 31 (`deploy/azure-backup`). Copies hold no drill record.
- No script rebuilds a new server. The Azure guide restores into a server that the one-server guide set up first.
- CI "Production rehearsal" runs `pnpm rehearse` (`src/e2e/rehearsal/public.rehearsal.ts`) with a 15-minute limit. It has no update, no rollback, and no timed rebuild.
- The north-star limit reads "Lose at most 24 hours of board changes."
- The human deploys, and the live server runs 0.58.0. Nothing can reach it, so every check runs locally or in CI.
- Baseline: the clean clone test needs pnpm on PATH, which this machine lacks. CI passed on main at 8fab53c0.
- Backlog: empty. CI lanes: `ci-lanes.mjs measure` on 2026-12-31 said "Move nothing", with no ADR on CI lanes yet.
