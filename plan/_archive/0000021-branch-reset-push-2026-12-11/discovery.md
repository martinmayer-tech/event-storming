---
title: "Discovery - 0000021-branch-reset-push"
summary: "Raw findings for the branch-reset push that failed after two squash merges."
---
# Discovery - 0000021-branch-reset-push

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000020-long-poll-early-wake-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` (`3ce56e4`) after PR #19 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.13.1`
- Repo instructions (`ravintio-overrides/instructions/`): None
- Constraining ADRs: 0004 (workspace and CI topology) and 0031 (third goal roadmap order).
- Backlog 0000021 is this row. 0000022 to 0000025 serve rows 19 to 22, so they stay.
- `ravintio-north-star/scripts/branch-reset.mjs` fetches with `--prune`, checks the remote branch with `ls-remote`, then pushes with `--force-with-lease` if found or `-u` if missing.
- The `cleanup-branch` job in `.github/workflows/ravintio.yml` deletes the PR head branch when a merged PR closes.
- After the 0000015 and 0000018 merges, the script failed with `git push failed: error: failed to push some refs`. A plain `git push -u` then created the branch, so the remote branch was gone by then.
- Cause: the cleanup job deleted the branch after `fetch` and `ls-remote` saw it, and before the lease push. The lease then no longer matched, and git refused the push.
- `ravintio-north-star/tests/branch-reset.test.mjs` covers the found and missing paths against a bare remote. No test covers a branch that disappears between the check and the push.

## Light self-check

- Expected behaviour: if the lease push fails and the remote branch is gone, the script pushes with `-u` and prints `branch-reset: upstream`.
- Acceptance check: a test deletes the remote branch in a `pre-push` hook during the lease push. The script still exits 0, and the remote branch sits at `main`.
- Version bump: none for the product. The pack manifest moves to 0.18.1.
