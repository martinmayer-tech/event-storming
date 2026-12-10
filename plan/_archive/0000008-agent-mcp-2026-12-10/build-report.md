# Build report - 0000008-agent-mcp

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 201 | 0 |
| P1 Plan | 3 | primary | 6 | 415 | 2 |
| P2 Implement | 5 | primary | 23 | 1389 | 3 |
| P3 Validate and Accept | 3 | primary | 16 | 969 | 1 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000008-agent-mcp

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 201 | 0 |
| P1 Plan | 3 | primary | 7 | 415 | 2 |
| P2 Implement | 5 | primary | 23 | 1389 | 3 |
| P3 Validate and Accept | 3 | primary | 16 | 969 | 1 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.
- CI duration: not measured.

## Agent assessment

- **Parallelism:**
  - P0 ran in the agent's own context, with the baseline in the background.
  - P1 ran the requirements writer and the risk, ADR, and manifest writer in parallel. The execution plan followed them.
  - P2 ran 5 agents in 3 batches. U1 ran alone, because U2 and U3 build on its package. U2 and U3 ran in parallel, then U4 and U5.
  - P3 ran verification, the security review, and the docs edit pass in parallel, with the clean clone in the background.
- **Self-corrections:** 2.
  - U2 returned a free-text error for an oversized file. Avoidable: the brief should name the `{status} {code}` form for client-side errors.
  - P3 reworked the config and tool hints for S-001, S-002, and S-004. Avoidable: the design named token secrecy but set no rule for the URL scheme or token characters.
- **Improvement suggestions:**
  - P0: restart local services and confirm them before the baseline after any worker restart. The first baseline failed on a stopped database.
  - P1: for a CLI that holds a secret, add criteria for transport security and input characters.
  - P2: when a unit leaves a file to avoid another unit's folder, assign that file to the other unit in the plan.
- **Stops:** none. One `Rework:` line:
  - REQ-001 (U1): the config refuses remote `http` and malformed tokens, and every tool carries MCP hints (S-001, S-002, S-004).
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
| code | primary | 5 | 1 |
| content | primary | 1 | 0 |
