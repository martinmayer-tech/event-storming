---
title: "ADR 0032: Branch reset race fallback"
summary: "When the lease push fails because the remote branch is gone, branch-reset.mjs pushes with -u instead."
status: "proposed"
component: "ravintio-north-star"
version: "0.18.1"
---
# ADR-0032 - Branch reset race fallback

**Feature:** 0000021-branch-reset-push
**Component:** ravintio-north-star
**Decided by:** agent
**Date:** 2026-12-11T00:13:34Z

## Context

`branch-reset.mjs` checks the remote branch with `ls-remote`, then pushes. The `cleanup-branch` job deletes the PR head branch when a merged PR closes. Twice, the job deleted the branch between the check and the push. The lease push then failed, and the agent had to push by hand.

## Decision

- If the lease push fails, the script checks the remote branch again with `ls-remote`.
- If the branch is gone, the script pushes with `-u` and prints `branch-reset: upstream`.
- If the branch still exists, the script exits 2 as before. It never pushes without the lease.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Plain `--force` push | Never fails on a race | Can overwrite a branch that changed | Loses the lease protection |
| Wait for the cleanup job before the reset | No script change | The job can finish after the close run ends | Leaves the race open |
| Retry the lease push after a fetch | Keeps the lease on every push | A deleted branch fails the lease again | Needs the `-u` path anyway |

## Consequences

**Positive:**
- One script call resets the branch after every merge.

**Negative:**
- A failed lease push costs one more `ls-remote` call.

## Related ADRs

- ADR-0004 - related-to
- ADR-0031 - related-to
