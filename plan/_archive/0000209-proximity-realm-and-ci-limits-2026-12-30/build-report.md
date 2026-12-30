# Build report - 0000209-proximity-realm-and-ci-limits

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 39 | 0 |
| P1 Plan | 0 | primary | 0 | 0 | 0 |
| P2 Implement | 0 | primary | 24 | 1449 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 28 | 0 |
| P4 Ship | 0 | primary | 25 | 1513 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000209-proximity-realm-and-ci-limits

## Agent assessment

- Scope: a follow-up fix after the twentieth goal report. The server realm gets the backend's proximity client, every CI job gets a time limit, and CI caches the proximity image (ADR-0213).
- Scope changes: two reviews from the proximity repository's session added more work. They added the kept secret, the move of the pin to 46b31dd, and `PROXIMITY_CONTEXT`. They also added the heartbeat check, the cap messages, the outage order, and the undo of 0.57.0.
- Known limits: the full undo of 0.57.0 ran on no server, and no browser test fills a space. The undo's migration path and the panel texts have tests.
- CI on main: the cache of PR 249 was out of reach from main, so the first main run built the image in each job. The Chromium job met a 429 from `public.ecr.aws`, and a rerun of that job read the cache that main had saved by then. A main-only warm-up job, run once when the pin changes, would stop this.
- Parallelism: none. The lead built every unit inline.
- Self-corrections: 4. An undo left the `canvas_snapshots` table, so migration 011 failed on the next update. A new service account held the default roles of the realm. A rerun after a halfway stop never removed them, so the client now comes from one call. A requirement held a passive phrase.
- Local checks: a throwaway Keycloak with the server realm passed every path of `proximity-setup.sh`. A throwaway PostgreSQL ran the sync-server suite.
- Screenshots: none, because the panel changes are text only.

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
| code | inline | 1 | 0 |
| config | inline | 2 | 0 |
| docs | inline | 1 | 0 |
