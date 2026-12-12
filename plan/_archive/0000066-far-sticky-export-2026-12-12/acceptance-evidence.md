---
title: "Acceptance Evidence - 0000066-far-sticky-export"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000066-far-sticky-export

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 at `src/board-model/test/canvas-json.test.ts:290`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1127 passed, 1 skipped, 0 failed. Baseline: 1126 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- One low finding, accepted. See `security-report.md`.

## Run evidence

- A real sync server exported a canvas with a stored sticky at x 2e8 and y -3e8. The file held the range edge.
- The file imported into a second canvas with 2 stickies. The old code answered 400 `invalid-canvas-file` and imported none.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
