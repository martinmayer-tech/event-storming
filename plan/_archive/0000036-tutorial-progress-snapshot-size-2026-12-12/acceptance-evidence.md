---
title: "Acceptance Evidence - 0000036-tutorial-progress-snapshot-size"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000036-tutorial-progress-snapshot-size

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1, REQ-001 AC-2, and REQ-002 AC-1 in `src/canvas-web/test/tutorial-progress-sync.test.ts`. REQ-002 AC-2 in `src/canvas-web/test/tutorial-panel.test.tsx`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1027 passed, 1 skipped, 0 failed. Baseline: 1021 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1: an unused destructured name failed lint in the pull merge. The merge now builds the record field by field. |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: on a canvas of 3,000 stickies, 19 progress PUTs all answered 204, trimmed, at most 135 bytes each.
- REQ-002 AC-2: a second browser resumed at "Read the history", and the imported stickies completed no step.
- Not verifiable: REQ-002 AC-1 in a browser, because the page shows no sign of the kept start. The unit test covers it.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0.
