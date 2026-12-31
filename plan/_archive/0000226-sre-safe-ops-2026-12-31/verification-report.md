# Verification Report - 0000226-sre-safe-ops

## What ran

- `src/e2e/rehearsal/ops.rehearsal.ts` on this Mac with Docker 29.10.2, through Playwright. It cloned the branch, started the production Compose files of `deploy/server` as project `es-rehearsal`, and removed them at the end. It passed in 3.4 minutes.
- The scripts in the working tree, invoked from the shell with the criterion inputs.
- The Vitest stand-in tests for the paths that the rehearsal cannot reach, such as a schema change and a failed rollback.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | CLI on the rehearsal stack | verified | `update.sh <good commit>` ended with 0 and printed "Updated from c1ac0f9 to ..." The checkout moved to the new commit. |
| REQ-001 AC-2 | CLI on the rehearsal stack | verified | `update.sh <broken commit>` saw the sync server turn unhealthy, rolled back to c1ac0f9, and ended with 6. `last-update.txt` read `result=rolled-back`, and the canvas and person counts stayed 1 and 1. |
| REQ-001 AC-2, schema change | Vitest stand-ins | verified | `update.test.ts`: the backup restores before the old version starts, and the record reads `restored=yes`. The rehearsal holds no release with a migration. |
| REQ-001 AC-3 | CLI | verified | With no settings, `update.sh` ended with 2 and named the reason. Six other refusals end with 2 in `update.test.ts`. |
| REQ-002 AC-1 | CLI on the rehearsal stack | verified | After `down --volumes` and the removal of the drill records, `rebuild.sh` drilled and restored the newest backup. It ended with 0, with 1 canvas and the same people. |
| REQ-002 AC-2 | CLI on the rehearsal stack | verified locally, CI pending | `rebuild.sh` took 66 seconds with warm images. CI job **Update and rebuild rehearsal** times it from cold images. |
| REQ-002 AC-3 | Vitest stand-ins and CLI | verified | `rebuild.test.ts`: a database with 4 canvases ends with 2 and builds nothing. With no settings, the script ended with 2. |
| REQ-003 AC-1 | CLI | verified | `backup.sh next 0 300` printed 3300, `next 1 30` printed 600, and `next 3 4000` printed 60. `INTERVAL_MINUTES=x` ended with 2. |
| REQ-003 AC-2 | Vitest with real `find` and files | verified | `drill.test.ts`: of 8 old backups, 4 stay, matching the retention rule. |
| REQ-003 AC-3 | Vitest with real `find` and files | verified | `offsite.test.ts`: a backup 121 minutes old stops the heartbeat with "no complete backup in the last 120 minutes". With 180-minute intervals it passes. |
