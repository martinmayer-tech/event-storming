# Build report - 0000230-touch-pan

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 3 | 183 | 0 |
| P1 Plan | 0 | primary | 1 | 102 | 0 |
| P2 Implement | 0 | primary | 15 | 912 | 0 |
| P3 Validate and Accept | 0 | primary | 4 | 253 | 0 |
| P4 Ship | 0 | primary | 0 | 29 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000230-touch-pan

**Run speed:** fast

## Agent assessment

- Scope: one light run in canvas-web. Two-finger pan and pinch zoom on the board canvas.
- Scope changes: none.
- Known limits: panels and the minimap take no gestures. A fling has no inertia. WebKit and Firefox run no browser spec for touch, because CDP touch input exists in Chromium only.
- Self-corrections: 8. The prose check refused four commits, the docs check refused two, and the ADR-0186 edit needed a Revision section. The browser spec needed the Stickies panel closed on a phone.
- Stops: none.
- Inherited failures: none. The baseline and the clean-clone suite both passed.
- Improvement: run the throwaway browser stack with the build's environment, so the page's connect policy allows its sync server.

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
| content | inline | 4 | 0 |
