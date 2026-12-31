# Acceptance Evidence - 0000226-sre-safe-ops

## Checks

| Check | Result |
|-------|--------|
| Library audit | No library added |
| Semantic coverage | 9 of 9 criteria map to a test: `update.test.ts` (REQ-001), `rebuild.test.ts` and `ops.rehearsal.ts` (REQ-002), `drill.test.ts` and `offsite.test.ts` (REQ-003) |
| Lint | `eslint .` clean |
| Types | `tsc -p src/e2e` clean |
| Tests | e2e Vitest suite: 303 passed, 0 failed. `ops.rehearsal.ts` passed locally in 3.4 minutes |
| Clean clone | Not run: this machine has no pnpm on PATH (`which pnpm` not found). CI runs the full suite in a clean checkout |
| Archetype gates | None installed |
| CI | Every check passed on PR #277. A timing test of sync-server failed once and passed on its rerun |
| Self-corrections | 2 |

## Security

No critical or high finding stays open. `rebuild.sh` refuses a live database (`deploy/server/rebuild.sh:51`). Neither script prints a setting. See `security-report.md`.

## Execution

- `update.sh` moved the rehearsal stack to a newer commit and ended with 0.
- A release with an unhealthy sync server rolled back to the old commit, ended with 6, and kept the data.
- `rebuild.sh` restored a new stack from a backup with no drill record in 66 seconds with warm images. In CI it took 103 seconds from cold images, against the 20-minute target.
- `backup.sh next` printed 3300, 600, and 60 for the three cases of the interval.
- No criterion is `not-verifiable`.

## Search evidence

- `which pnpm`: not found. `which shellcheck`: not found. `dash -n` passed on both new scripts.

## Docs edit pass

One cycle on `deploy/server/README.md` and `src/e2e/docs/test-coverage.md`, 13 edits. `prose-check.mjs` exit 0.
