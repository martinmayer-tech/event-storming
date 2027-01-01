# Build report - 0000229-invite-username

**Run speed:** fast

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 21 | 1263 | 0 |
| P1 Plan | 1 | primary | 4 | 255 | 0 |
| P2 Implement | 0 | primary | 27 | 1668 | 0 |
| P3 Validate and Accept | 1 | primary | 6 | 377 | 0 |
| P4 Ship | 0 | primary | 0 | 45 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000229-invite-username

## Agent assessment

- Scope: five requirements in five units. The set-up routes, the set-up page and renames, the realm policy, the browser spec, and the living docs.
- Scope changes: during P0 the human answered four questions through the coordinator. The answers cover renames in the account console, the page layout, the live username check, and a changed address. The brief and ADR-0233 to ADR-0235 quote them.
- Parallelism: none. Units U1 to U5 ran in one context, one after another, because each builds on the one before. One subagent audited rename keys in P1, and one ran the docs edit pass in P3.
- Self-corrections: 4 cycles.
  - The coverage row drift was avoidable with the coverage guard run before the full suite.
  - The flaky 0000228 Resend press was not avoidable from this run's code. It comes from the Share panel.
  - The missing axe check with a cross was avoidable with a read of REQ-002 AC-3 while writing the spec.
  - The ADR-0182 edit was avoidable with a read of the append-only ADR rule first.
- Marker order: the U3 code, the `auth.ts` change, and the U5 docs fixes landed before their RED markers. The build log records each.
- Stops: none.
- Rework lines:
  - REQ-004 (U5): the canvas-web coverage rows summed to 1073 against 1074.
  - REQ-002 (U4): the 0000228 case failed 2 runs in 9, so the Resend press waits for the list.
  - REQ-002 (U4): the spec now runs axe with the cross too.
- Inherited failures: none.

## Improvement suggestions

- P0: reproduce a reported bug on a copy of the live realm's user profile, not only on the realm files. The live profile may differ.
- P2: run the coverage count guard after each docs unit, since it is fast and catches row drift.
- P3: keep a documented throwaway stack config for the browser spec, so a busy local stack doesn't block it.

## Backlog candidates

- The Share panel drops a press while its list reloads (`src/canvas-web/src/SharePanel.tsx`, the `change` helper). A press should wait or queue.
- Let an Owner clear an unverified address on the Team page, against address squatting at set-up (S-003).

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 2 (REQ-002) | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 4 | 1 |
| content | inline | 1 | 1 |
| unclassified | unclassified | 0 | 1 |
