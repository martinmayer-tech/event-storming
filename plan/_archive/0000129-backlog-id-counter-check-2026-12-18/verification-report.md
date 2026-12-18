# Verification Report - 0000129-backlog-id-counter-check

## Started

- No service. The target is a pack script, run on a copy of this repo's `plan/` folder in the scratchpad.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Low counter | CLI: counter set to `0000043`, `reserve-id.mjs 1` | verified | Exit 0. Printed `0000130`. Stderr named `0000043` and `0000129`. The counter read `0000131` |
| AC-2: High counter | CLI: counter set to `0000500`, `reserve-id.mjs 1` | verified | Exit 0. Printed `0000500` with no stderr line |
