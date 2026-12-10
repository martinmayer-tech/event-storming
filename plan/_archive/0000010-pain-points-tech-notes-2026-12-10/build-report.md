# Build report - 0000010-pain-points-tech-notes

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 5 | 353 | 0 |
| P1 Plan | 3 | primary | 5 | 347 | 1 |
| P2 Implement | 6 | primary | 30 | 1854 | 3 |
| P3 Validate and Accept | 3 | primary | 14 | 860 | 1 |
| P4 Ship | 0 | primary | 0 | 57 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

## Agent assessment

- **Parallelism:**
  - P0 ran in the agent's own context.
  - P1 ran 3 writers in one batch: requirements, the ADR and plan, and the migration and OpenAPI.
  - P2 ran 6 agents in 3 batches. U1 ran alone, then U2, U3, and U4 in parallel, then U5 and U6.
  - P3 ran verification, the security review, and the docs edit pass in parallel, with the clean clone in the background.
- **Self-corrections:** 3.
  - P2 added `note` to the event stream fields after the U6 docs pass found the gap. Avoidable: the U2 brief named the REST bodies but not `events.ts`.
  - P3 fixed the `get_changes` warning (S-001). Avoidable: the risk register named the sticky tools but not the change feed.
  - P3 fixed the cleared-note event (S-002). Avoidable: the P2 fix tested a set note only.
- **Improvement suggestions:**
  - P1: when a field joins a shared schema such as `StickyPatch`, list every reader of that schema in the Test impact scan.
  - P2: a docs unit should check each new quirk ID against the IDs that other components use. U6 reused Q-29.
  - P3: the verification agent ran while P3 fixes landed. It reran its scripts, which cost time. Land security fixes before verification starts when the review finishes first.
- **Stops:** none. Three `Rework:` lines:
  - REQ-004 (U2): `events.ts` left `note` out of `PATCH_FIELDS`, so a note-only edit sent no `sticky.updated` message.
  - REQ-005 (P3-security): `get_changes` warned about sticky text only, so notes reached the model unmarked (S-001).
  - REQ-004 (P3-security): a cleared note left the stream as empty changes, so agents kept the old note (S-002).
- **Hook blocks:** the prose hook blocked one commit for a passive sentence. It reran after a rewrite.
- **Inherited failures:** none.
- **Backlog:** S-003 filed as 0000019-sticky-body-cap.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-004) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 1 | 2 |
| code | primary | 5 | 1 |
| content | primary | 1 | 0 |
