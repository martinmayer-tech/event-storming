---
title: "Verification Report - 0000044-history-load-older-reset"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000044-history-load-older-reset

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to a new canvas and added 55 stickies, which wrote 55 history rows.
2. The spec held the first history request with a `before` cursor, using `page.route`.
3. It opened **History**, read 50 rows, and pressed **Load older**. The button turned disabled.
4. It closed the panel, released the held request, and opened the panel again.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser | verified | After the reopen, the panel showed 50 rows and an enabled **Load older**. A press loaded 55 rows, all 55 ids unique. The page sent 2 older page requests in all. |

The late answer from the closed open added no rows to the new open.
