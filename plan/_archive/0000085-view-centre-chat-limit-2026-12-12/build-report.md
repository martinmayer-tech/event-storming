# Build report - 0000085-view-centre-chat-limit

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 30 | 0 |
| P1 Plan | 0 | primary | 0 | 34 | 0 |
| P2 Implement | 0 | primary | 5 | 352 | 0 |
| P3 Validate and Accept | 1 | primary | 1 | 116 | 0 |
| P4 Ship | 0 | primary | 0 | 1 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000085-view-centre-chat-limit

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 3.
  - The first test assumed both pan limits pass the chat limit. Only one side does. Avoidable: compute both sides before writing the test.
  - The docs pass removed an ADR cite that sat on the wrong row. Avoidable: cite on a row that names the changed state.
  - The ship check then flagged the registry, so the agent cited ADR-0101 on the view state. Avoidable: rerun the ship check after each docs pass.
- **Improvement suggestions:**
  - P3: rerun `docs-check.mjs ship` right after the docs pass commit.
- **Stops and rework:**
  - Stops: none.
  - Rework: REQ-001 (U1): the agent fixed the test premise.
  - Rework: REQ-001 (U2): the agent moved the registry cite to the view state.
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
| code | inline | 1 | 0 |
| content | inline | 1 | 1 |
| unclassified | unclassified | 0 | 1 |
