# Build report - 0000084-lone-surrogate-storage

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 33 | 0 |
| P1 Plan | 0 | primary | 0 | 38 | 0 |
| P2 Implement | 0 | primary | 5 | 334 | 0 |
| P3 Validate and Accept | 1 | primary | 5 | 339 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000084-lone-surrogate-storage

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while the suite and Playwright ran.
- **Self-corrections:** 3.
  - Two ADR cites pushed `docs/api-index.md` over its word limit. Avoidable: add one cite per file that sits at its limit.
  - Lint refused a NUL inside a regular expression. Avoidable: run lint before the P2 commit.
  - The docs pass restored the export row wording and moved a cite. Avoidable: test each trim against its meaning.
- **Improvement suggestions:**
  - P2: run `pnpm -s lint` with the affected tests in each cycle.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U2): the agent dropped a cite and trimmed a word in `docs/api-index.md`.
  - Rework: REQ-001 (U1): the agent kept the NUL check out of the pattern.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-001) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 1 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 0 | 1 |
