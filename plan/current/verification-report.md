---
title: "Verification Report - 0000097-web-display-name-code-points"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000097-web-display-name-code-points

## Started

- The hunt pass 9 probe `dispname.mts` imported the shipped `displayName` and the server `personName` with `tsx`. No server ran.

## Run

1. Old code: the new unit test failed. A name of 40 emoji showed 32.
2. New code: the probe gave 40 code points for 40 emoji and 41 for "a" plus 40 emoji. Neither held a lone surrogate. Both equalled the server name.
3. `startAuth` passes the claim through `displayName` at `src/canvas-web/src/auth.ts:132`. The AC-2 menu test still shows 64 of 80 letters.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Probe of the shipped function and unit test | verified | Steps 1 to 3. `src/canvas-web/test/auth.test.tsx:294`. |
