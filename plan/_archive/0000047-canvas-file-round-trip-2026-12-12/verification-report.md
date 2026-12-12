---
title: "Verification Report - 0000047-canvas-file-round-trip"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000047-canvas-file-round-trip

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. The spec built a canvas file of 3600 stickies with Japanese text through `board-model`.
2. The file held 6,032,569 bytes and 2,432,569 characters. The old byte check refused any file over 5,242,880 bytes.
3. `alice` signed in to a new canvas in Chromium and imported the file.
4. The spec pressed **Export JSON** and parsed the downloaded file.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser and controls tests | verified | Chromium downloaded the export, and the file held all 3600 stickies. The link and the 40 s revoke rest on `src/canvas-web/test/canvas-json-controls.test.tsx:188`. |
| REQ-001 AC-1, Firefox and Safari | none | not-verifiable | This container has Chromium only. The fix follows the pattern that download helpers use for those browsers. |
| REQ-001 AC-2 | Browser and controls tests | verified | The page imported the 6 MB file and reported "Imported 3600 stickies. Skipped 0." The 15 MiB refusal rests on the controls test of the size cap. |
