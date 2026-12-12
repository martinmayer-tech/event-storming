---
title: "Acceptance Evidence - 0000067-nudge-clamped-position"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000067-nudge-clamped-position

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/keyboard-move.test.tsx:191`. REQ-002 AC-1 at `:202`, AC-2 at `:214`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1130 passed, 1 skipped, 0 failed. Baseline: 1127 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- One low finding, accepted. See `security-report.md`.

## Run evidence

- In the browser, an edge nudge read x 100000000, where the sticky stayed. The old code read x 100000010.
- A sticky at x 2e8 stayed put on ArrowRight and moved to the edge on ArrowLeft. The old code moved it left on ArrowRight.
- A nudge on x left a far y alone. The old code snapped y to the edge.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 4 edits, and 1 stale line fixed after it. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
