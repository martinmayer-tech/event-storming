# Build report - 0000001-walking-skeleton

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 2 | 125 | 0 |
| P1 Plan | 0 | primary | 2 | 140 | 0 |
| P2 Implement | 13 | primary | 13 | 827 | 3 |
| P3 Validate and Accept | 1 | primary | 3 | 195 | 0 |
| P4 Ship | 0 | primary | 0 | 14 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:** P2 ran three batches. The REQ-002 and REQ-003 test-writers ran at once. Their implementers overlapped with the REQ-004 test-writer. P1 and P3 ran in sequence, because each artifact fed the next.
- **Self-corrections:** 0. The P3 loopback port fix came from the security review, not a failed check.
- **Improvement suggestions:**
  - P0: set `Build target: local` for Node stacks that use Compose only as a run target. The `docker` target forbids host runtimes that CI needs.
  - P2: name the shared-tree rules in every refactor prompt. One refactor agent ran `git stash` while other agents worked.
  - P2: a cross-component end-to-end test reaches GREEN before its own test-writer runs. Write such tests first, or record RED from a negative control.
  - P3: the local Docker build needs the session proxy CA as a build secret. Docker Hub returned HTTP 429, so images came from `mirror.gcr.io`.
- **Stops:** none. No `Blocked:` stop and no `Rework:` line.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 1 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | primary | 3 | 0 |
| config | inline | 2 | 0 |
| docs | primary | 1 | 0 |
| test | primary | 1 | 0 |
