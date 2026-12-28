# Build report - 0000186-mcp-web-address

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 29 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 8 | 539 | 0 |
| P3 Validate and Accept | 0 | primary | 3 | 190 | 0 |
| P4 Ship | 0 | primary | 17 | 1064 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000186-mcp-web-address

**Run speed:** standard

## Agent assessment

- Scope: the MCP server takes the web address of the app, with or without a scheme. The roadmap had no row, so the run reserved id 0000186 and added a row under the nineteenth goal.
- Parallelism: none. The four units were small, so the lead built them in turn.
- Self-corrections: 1. A local `vite preview` showed that the plugin served the file without the policy headers. U4 added a failing test and the fix.
- Plan change: the coordinator added the scheme-free forms and the named examples during P0. Both landed in U2, U3, and U4.
- Stops: none.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it. It started its own nginx container on port 18186 and stopped it after the check.
- The agent ran no local Playwright or rehearsal. CI judges both.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 4 | 0 |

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
| code | inline | 4 | 0 |
