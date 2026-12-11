# Acceptance evidence - 0000021 branch reset push

## Checks

| Check | Result |
|-------|--------|
| App suites with PostgreSQL, clean clone | 843 passed, 0 failed, 1 skipped |
| Pack suite, clean clone | 201 passed, 0 failed, 4 skipped |
| Pack suite, working tree | 202 passed, 0 failed, 3 skipped |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0.

The first clean-clone run lost its database when the Docker daemon stopped. 49 `sync-server` tests failed with `ECONNREFUSED 127.0.0.1:5433`. The rerun, after a daemon restart, passed.

## Security

Overall risk: low. No critical or high finding.

- S-001 (low, mitigated): `ravintio-north-star/scripts/branch-reset.mjs` keeps `--force-with-lease`, and pushes with `-u` only after a second `ls-remote` finds no branch.
- S-002 (informational): the `pack-tests` job runs on every PR and still reads the repo only.

## Execution

| Criterion | Outcome |
|-----------|---------|
| AC-1: a branch deleted after the check gets a push with `-u` | verified. The fixed script exited 0 with `branch-reset: upstream`. The `main` copy reproduced the merge failure. |
| AC-2: a branch that moved after the check exits 2 | verified, the branch keeps its new commit |
| AC-3: the pack suite passes in this project | verified, 0 failures |

Not verifiable: none. Missing programs: none.

## Human decision

The human chose to fix the 5 inherited pack tests in this project (ADR-0005 revision) and to add WebRTC to the stack.

## Docs edit pass

- Changed docs: ADR-0032, the ADR-0005 and ADR-0031 revisions, and `docs/decisions-index.md`.
- Cycles: 1. Final `prose-check.mjs` exit code: 0.
