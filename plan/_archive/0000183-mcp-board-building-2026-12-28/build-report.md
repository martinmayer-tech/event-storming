# Build report - 0000183-mcp-board-building

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 81 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 39 | 2395 | 0 |
| P3 Validate and Accept | 0 | primary | 5 | 350 | 0 |
| P4 Ship | 0 | primary | 19 | 1189 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build Report - 0000183-mcp-board-building

**Run speed:** standard

## Agent assessment

- Scope: one run shipped bundle 4, with two roadmap rows: 0000183 MCP board-building tools and 0000184 MCP facilitation prompts. It also added team agent tokens, the **Agent tokens** page, and the token wording in the Share panel.
- Parallelism: the lead built the batch model and the team token store first, as U1 and U2. Five helpers then built U3 to U7 in parallel, each in its own files. A sixth helper wrote the component records. Only the lead logged markers and committed.
- Each helper wrote its failing tests first and stopped. The lead ran each helper's tests on their own, logged RED, and then let the helper write the code. Each RED and GREEN carries its own second.
- Self-corrections: 2.
  - U1's GREEN line said the types checked before tsc finished. tsc then refused one test call, and the lead fixed it and logged a correction.
  - The line script adds its own time, so early lines carried two times and two Complete lines. The lead removed the extras and logged the fix.
- Plan change: none.
- Stops: none.
- U10 passed on its first run, as U4 and U5 had built each piece it checks. It is a check of the whole bundle 5 path.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it. It started its own PostgreSQL 16 container on port 55432 for the database tests, and its own servers on ports 1240 and 5180.
- U8 could not pass here. The local Keycloak answers the team API with a directory error, so the Team page fails before the new page loads. CI judges U8.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here.
- The agent ran no local perf pair. The CI Performance gate measures the change.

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
| code | inline | 9 | 0 |
