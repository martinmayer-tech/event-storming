---
title: "ADR 0005: Run the pack suite only when a PR changes the pack"
summary: "The pack-tests CI job runs the pack suite only for PRs that change ravintio-north-star/."
status: "accepted"
component: "workspace"
version: "0.1.0"
---
# ADR-0005 - Run the pack suite only when a PR changes the pack

**Feature:** 0000001-walking-skeleton
**Component:** workspace
**Decided by:** human (option a), recorded by the agent
**Date:** 2026-12-09

## Context

The `pack-tests` job in `.github/workflows/ravintio.yml` runs the pack suite on every PR. Three pack tests read files from the pack's source repo. They expect the pack's suite command in `product.yml` and the pack's own ADR 0008. This project has its own `product.yml` and ADRs, so those tests fail on PR #1.

## Decision

The job first checks `git diff origin/{base}...HEAD -- ravintio-north-star/`. If the PR changes no pack file, the job skips the suite and passes. Otherwise the suite runs as before.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Skip the 3 tests in the pack test files | The suite runs on every PR | Each pack update can bring the failure back | Edits the pack for one project |
| Fix the tests in the pack's upstream repo | Fixes every project | PR #1 waits for an outside change | The human chose option (a) |

## Affected Components

| Component | Impact |
|-----------|--------|
| workspace | CI skips the pack suite on PRs that leave the pack alone |

## Consequences

**Positive:**
- Application PRs get a green CI run.

**Negative:**
- A PR that changes the pack still meets the 3 failing tests.

**Risks:**
- A wrong diff base could skip the suite on a pack change. The job prints its decision.

## Revision

**Date:** 2026-12-11
**Feature:** 0000021-branch-reset-push
**Decided by:** human, recorded by the agent

0000021 changes a pack script, so the pack suite ran and 5 tests failed. The human chose to fix them in this project.

- 3 tests read files from the pack's source repo. Each now skips when its file is absent or `product.yml` names a project suite.
- 2 archived build logs gained their `Merged:` line. `post-squash.mjs` had written that line to a second folder.
- `.github/workflows/ravintio.yml` matches the pack's `hooks/ravintio.yml` again, so CI runs the pack suite on every PR. The job no longer checks which paths the PR changes.

