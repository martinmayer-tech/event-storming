---
title: "Requirement: REQ-004 - Convergence proof"
summary: "A seeded test reorders, drops, and duplicates updates across 5 documents and proves every copy converges."
status: "active"
version: "0.6.0"
---
# Requirement: REQ-004 - Convergence proof

**Feature:** 0000006-sync-resilience
**Source:** US-004
**Priority:** must-have

## User Story

As a maintainer, I run a seeded test that reorders, drops, and duplicates updates, so that I know every copy converges.

## Functional Requirements
- Component: board-model, with docs for the merge rules.
- `src/board-model/test/convergence.test.ts` uses a seeded pseudo-random generator. The same seed gives the same run.
- Each run applies 1,000 random operations across 5 Yjs documents. Operations are add, edit, move, and delete through the board-model API.
- The test delivers each update to the other documents in random order. It drops 10% of deliveries and duplicates 10%.
- After the operations, every pair of documents exchanges updates by state vector.
- The oracle compares `listStickies` output, never the raw map JSON.
- The oracle records each sticky id added and each id deleted on any document.
- CI runs a fixed list of 100 seeds in the existing Vitest job. A failing case prints its seed in the test name and the message.
- The board-model docs state the merge rules. A delete wins over a concurrent move or edit. Different fields merge.
- One field changed on both sides resolves by Yjs client id.
- Test: the convergence test itself, in Vitest.

## Acceptance Criteria
- [ ] AC-1: All copies converge after random delivery
  - Given 5 documents and a seed
  - When the test applies 1,000 random operations with random order, 10% drops, and 10% duplicates
  - And the documents exchange state vectors
  - Then all 5 `listStickies` outputs are equal
- [ ] AC-2: The final ids match the oracle
  - Given the same run
  - When the test compares the final sticky ids with the oracle
  - Then the ids equal the ids added minus the ids deleted on any document
  - And no id appears twice
- [ ] AC-3: CI runs fixed seeds and prints a failing seed
  - Given the fixed list of seeds in the test file
  - When CI runs the Vitest job and one seed fails
  - Then the job fails
  - And the output names the failing seed

## Dependencies
- 0000002-eventstorming-stickies: the board-model API and `listStickies`
- ADR-0003: the canvas document schema
