# Build report - 0000018-bounded-history-writes

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 82 | 0 |
| P1 Plan | 0 | primary | 0 | 17 | 0 |
| P2 Implement | 0 | primary | 8 | 537 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 242 | 0 |
| P4 Ship | 0 | primary | 0 | 11 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000018-bounded-history-writes

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass while the clean-clone suite ran. P2 ran its two units in sequence, because the docs unit described the code unit.
- **Self-corrections:** 1.
  - A P2 log line gave 841 passed for a full suite run that passed 793 and stopped before e2e. Avoidable: copy the counts from the runner summary lines, not from a sum done by hand.
- **Improvement suggestions:**
  - P2: run the full suite with `pnpm -r --no-bail`, so one failing package does not hide the packages after it.
  - P3: keep the lock-based lag check as a script in the repo, so a later history change can rerun it.
- **Stops:** none. No `Rework:` line.
- **Inherited failures:** none. The `agent-mcp` long poll test failed 1 run in 4 here but passed in the baseline. Backlog 0000020 holds it.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 0 |
| content | inline | 1 | 0 |
