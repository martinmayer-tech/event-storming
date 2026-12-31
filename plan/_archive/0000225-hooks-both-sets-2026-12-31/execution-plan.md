# Execution Plan - Both sets of Git hooks run

**Feature:** 0000225-hooks-both-sets
**Version:** e2e 0.55.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | none |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-both-sets-run.md](requirements/req-001-both-sets-run.md) | Each commit and push runs the secret scan, then the pack hook of the same name |
| [req-002-setup-keeps-hooks.md](requirements/req-002-setup-keeps-hooks.md) | A later pack setup run keeps `.githooks` as the hooks path |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | A secret still blocks the commit and the push | 100% of the hook test cases | `secret-hooks.test.ts` |

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| `.githooks/` and `package.json` change | `src/e2e/repo/secret-hooks.test.ts` | U1, U2 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `.githooks/pre-commit` | 2cd86bf1 | U1 |
| `.githooks/pre-push` | 2cd86bf1 | U1 |
| `.githooks/commit-msg` | new | U1 |
| `.githooks/run-pack-hook.sh` | new | U1 |
| `.githooks/install.sh` | new | U2 |
| `package.json` | 2cd86bf1 | U2 |
| `src/e2e/repo/secret-hooks.test.ts` | 2cd86bf1 | U1, U2 |
| `README.md` | 2cd86bf1 | U2 |
| `docs/adr/0225-hooks-both-sets.md` | new | U3 |
| `docs/decisions-index.md` | 2cd86bf1 | U3 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `.githooks/`, the hook test | 1 | U2 edits the same test | none |
| U2 | U1 | `.githooks/install.sh`, `package.json`, the hook test, `README.md` | 2 | none | none |
| U3 | none | `docs/adr/0225-hooks-both-sets.md`, `docs/decisions-index.md` | 2 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Git 2.20 or later reads `extensions.worktreeConfig` | A later setup run turns the secret scan off again |

## Open Questions

None.
