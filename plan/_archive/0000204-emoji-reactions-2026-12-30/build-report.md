# Build report - 0000204-emoji-reactions

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 1 | 61 | 0 |
| P1 Plan | 0 | primary | 0 | 14 | 0 |
| P2 Implement | 0 | primary | 26 | 1595 | 0 |
| P3 Validate and Accept | 0 | primary | 1 | 60 | 0 |
| P4 Ship | 0 | primary | 24 | 1471 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000204-emoji-reactions

## Agent assessment

- Scope: bundle step 2d of the twentieth goal. People react to a sticky with seven emoji, as in Miro. Pills with counts sit on the bottom line and turn with a diamond, in the app and in board images. Agents read the counts, and the owner can hide them while a vote is open (ADR-0206).
- Scope changes: none. The server PNG draws vector marks in place of emoji, as ADR-0206 records.
- Known limits: board images draw no pins, so a pinned sticky's pills sit further right in an image. A pill on an unselected sticky draws on the canvas only, so the first press selects the sticky.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 3. A P1 log line ran past 25 words. The screenshot spec ticked two rows in the Stickies list. The pill emoji overlapped its count.
- Test order: the U4 image cases passed before their RED marker, since U2 had already drawn the pills in the shared renderer.
- Screenshots: Playwright from the e2e package ran a local build on ports 1240 and 5180, with the local Keycloak for sign-in. A scratch script drew the server PNG.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 5 | 0 |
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
| code | inline | 5 | 0 |
| docs | inline | 1 | 0 |
