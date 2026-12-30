# Build report - 0000203-sticky-look-fixes

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 7 | 0 |
| P1 Plan | 0 | primary | 0 | 12 | 0 |
| P2 Implement | 0 | primary | 11 | 717 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 116 | 0 |
| P4 Ship | 0 | primary | 21 | 1261 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000203-sticky-look-fixes

## Agent assessment

- Scope: a fix between bundles 2 and 3 of the twentieth goal. On a hotspot or opportunity, the author's name and the pins turn with the diamond. An agent's sticky reads "Agent: " and its token name, with no spark. The aggregate is a pale teal with a darker teal edge (ADR-0205).
- Cause: the scene and the image placed the name in the sticky's bounding box, while ADR-0199 turned only the shape and the text.
- Scope changes: none. The resolved tick and the vote tag stay flat, and ADR-0205 records why.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 2. A RED log line gave wrong counts, and a second line corrected them. The contrast test first asked for 14:1, and the pale fill reaches about 13.7:1.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180, with the local Keycloak for sign-in.
- CI: every check on PR 234 and the merge run on main passed first time.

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
| code | inline | 3 | 0 |
| docs | inline | 1 | 0 |
