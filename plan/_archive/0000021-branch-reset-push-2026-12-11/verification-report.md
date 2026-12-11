# Verification report - Branch reset push

**Feature:** 0000021-branch-reset-push

## What ran

- A bare remote and a clone in the scratchpad, with `main` at a new squash commit and `sess` at old work.
- A `pre-push` hook in the clone deleted `refs/heads/sess` on the remote once, during the first push. This matches the cleanup job deleting the branch after the script's check.
- The fixed `branch-reset.mjs`, then the `origin/main` copy of the script, on the same setup.
- The pack suite with `node --test ravintio-north-star/tests/*.test.mjs`.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| AC-1: a branch deleted after the check gets a push with `-u` | CLI | verified | The fixed script printed `branch-reset: upstream`, exited 0, and the remote `sess` sat at `main`. The `main` copy exited 2 with `git push failed: error: failed to push some refs`, the error from the 0000015 and 0000018 merges, and left no `sess` branch. |
| AC-2: a branch that moved after the check exits 2 | CLI, through `node:test` | verified | The test moves the remote branch in the hook. The script exits 2 and the branch keeps its new commit. |
| AC-3: the pack suite passes in this project | CLI | verified | 202 passed, 0 failed, 3 skipped. The 3 skips name the pack's source repo. |

Not verifiable: none.
