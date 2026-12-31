# Build report - 0000227-dns-cname-guide

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 26 | 0 |
| P1 Plan | 0 | primary | 0 | 40 | 0 |
| P2 Implement | 0 | primary | 0 | 25 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 2 | 0 |
| P4 Ship | 0 | primary | 0 | 16 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000227-dns-cname-guide

**Run speed:** fast

## Agent assessment

- Scope: one light run. A docs fix to the DNS steps.
- Scope changes: the rebuild step also names the case of six `A` records, because Terraform makes them.
- Known limits: `deploy/aws` and `deploy/ovh` still make six `A` records.
- Self-corrections: 3. The prose check refused three commits for long sentences.
- Stops: none.
- Inherited failures: none known. The full suite ran in CI only.
- Improvement: keep change-log lines short on the first write.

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
| content | inline | 1 | 0 |
