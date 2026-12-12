---
title: "Verification Report - 0000072-history-delete-merge"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000072-history-delete-merge

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys. An event stream kept the canvas loaded.
- An agent imported sticky A. The owner deleted A over REST 5.5 s later.
- The agent imported A again. The owner then changed A's text within 5 s of the delete.
- The probe read `GET /history`. It ran on new code and on the `origin/main` copy of `history.ts`.

## Run

1. New code: four entries. The owner's update read "edited by owner". The owner's delete kept "first" and its own time.
2. Old code: three entries. The owner's delete read "edited by owner" and took a later time than the re-import entry. No update entry existed.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | HTTP probe and recorder test | verified | Steps 1 and 2. `src/sync-server/test/history.test.ts:216`. |
