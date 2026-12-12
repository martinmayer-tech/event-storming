# Build report - 0000071-offline-diff-sync

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 64 | 0 |
| P1 Plan | 0 | primary | 0 | 42 | 0 |
| P2 Implement | 0 | primary | 7 | 460 | 0 |
| P3 Validate and Accept | 1 | primary | 2 | 177 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000071-offline-diff-sync

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The docs pass subagent ran while the agent wrote the P3 reports.
- **Self-corrections:** 4.
  - The first provider test reconnected before its socket closed, so it timed out on new code too. Avoidable: wait for the close event, as the hunt probe did.
  - Word-neutral edits pushed `component-registry.md` and `architecture-overview.md` over their limits. Avoidable: count words before each edit.
  - The first registry citation sat on the storage list. Avoidable: put each citation next to the fact it supports.
  - One report cite named the wrong test line. Avoidable: grep the feature id before writing cites.
- **Improvement suggestions:**
  - P2: start a provider test from a working probe, with its waits.
  - P3: limit WebSocket connections per client address at the reverse proxy, as the security report says.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1). The test reconnected before the first close ended.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-001) | 2 | ok |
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
| unclassified | unclassified | 0 | 1 |
