---
title: "Verification Report - 0000071-offline-diff-sync"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000071-offline-diff-sync

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- A Hocuspocus provider synced, went offline, imported 3,000 stickies of 300 euro signs each, and reconnected.
- After 6 s the probe read `GET /stickies` and the provider's close codes.
- The same probe ran against the `origin/main` copy of `index.ts`.

## Run

1. New code: the server held 3,000 stickies. The only close was the 1005 from the planned disconnect. The provider held no unsynced changes.
2. Old code: the server held 0 stickies. Each reconnect closed with 1009, and the provider kept its unsynced changes.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Provider probe and provider test | verified | Steps 1 and 2. `src/sync-server/test/import-sync.test.ts:74`. |
| REQ-001 AC-2 | Raw socket test | verified | `src/sync-server/test/import-sync.test.ts:115` closes with 1009 at 16 MiB plus one byte. |
