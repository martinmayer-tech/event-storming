---
title: "Verification Report - 0000048-sync-server-config-manifest"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000048-sync-server-config-manifest

## Started

- The guard test `src/sync-server/test/config-manifest.test.ts` through Vitest.
- `src/sync-server/src/main.ts` through `tsx`, with memory storage, stopped after the check.

## Run

1. The agent added a scratch file `src/zz-probe.ts` that reads `PROBE_SETTING`, then ran the guard test.
2. The agent deleted the file and ran the test again.
3. The agent started the server with a 5-character `TURN_SECRET`.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Guard test with and without a probe | verified | With the probe, all 3 tests failed and named `PROBE_SETTING`. Without it, all 3 passed. |
| REQ-001 AC-2 | Guard test with and without a probe | verified | The table check failed on the probe, then passed once the probe left. |
| Manifest rule for `TURN_SECRET` | Process start | verified | The server exited 1 with the line `{"event":"turn-config-invalid","reason":"TURN_SECRET holds fewer than 16 characters"}`. |
