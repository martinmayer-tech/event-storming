---
title: "Acceptance Evidence - 0000075-fractional-coordinate-save"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000075-fractional-coordinate-save

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/edit-move-delete.test.tsx:377`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1150 passed, 1 skipped, 0 failed. Baseline: 1149 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- In the browser, a drag at 272% zoom left x at 58.39397205857212. A text edit then saved, and the form closed.
- Old code kept the form open after **Save** for the same sticky.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 2 cycles, 9 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
