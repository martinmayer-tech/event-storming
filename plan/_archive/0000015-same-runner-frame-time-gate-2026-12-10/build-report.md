# Build report - 0000015-same-runner-frame-time-gate

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 110 | 0 |
| P1 Plan | 0 | primary | 0 | 23 | 0 |
| P2 Implement | 0 | primary | 15 | 927 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 247 | 0 |
| P4 Ship | 0 | primary | 0 | 12 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000015-same-runner-frame-time-gate

## Agent assessment

- **Parallelism:** one fresh-context subagent ran the P3 docs edit pass. The clean-clone suite and the unpaired perf run also ran side by side in P3. P2 ran its three units in sequence, because U2 used the U1 gate and U3 documented both.
- **Self-corrections:** 1.
  - A string replace in the test realm matched the new redirect entry a second time and joined two URIs. Avoidable: a JSON edit through a parser, not a text replace, keeps entries apart.
- **Improvement suggestions:**
  - P2: start Keycloak from the edited realm before the first commit of a realm change. A broken realm then fails at once.
  - P0: list lint and tool config files in Component Paths when a feature adds a folder at the repo root.
- **Stops:** none. One `Rework:` line, for the realm redirect entry above.
- **Inherited failures:** none.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 1 (REQ-002) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 1 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 2 | 0 |
| content | inline | 1 | 0 |
| unclassified | unclassified | 0 | 1 |
