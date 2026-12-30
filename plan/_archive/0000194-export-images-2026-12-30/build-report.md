# Build report - 0000194-export-images

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 27 | 0 |
| P1 Plan | 0 | primary | 0 | 23 | 0 |
| P2 Implement | 0 | primary | 27 | 1625 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 0 | 0 |
| P4 Ship | 0 | primary | 41 | 2481 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- Scope: bundle 2 of the twentieth goal shipped rows 0000194 and 0000197 in one run (ADR-0201). People export board images from the app, and agents fetch the same images from the server (ADR-0203).
- One SVG renderer in board-model serves the app export, the image route, and the MCP tool. The sticky styles and the text fit rule moved into board-model, so the scene reads the same copy.
- Scope changes: none.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 2. CI axe found the taller board menu over the History close button, so menu rows shrank to 32 px. A review before the merge found a new moderate `minimatch` advisory on main, so the ADR and security report now state both advisories.
- Stops: a second agent took over the run before the merge. It reviewed the commit, amended the audit note, and finished the ship.
- Local Chromium ran `export-image.spec.ts`, and CI ran every browser.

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
| code | inline | 4 | 1 |
| docs | inline | 1 | 0 |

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
| docs | inline | 1 | 0 |
