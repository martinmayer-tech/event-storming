---
title: "Acceptance Evidence - 0000062-undo-delete-one-step"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000062-undo-delete-one-step

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/delete-undo.test.tsx:111`. AC-2 at `:129`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1111 passed, 1 skipped, 0 failed. Baseline: 1110 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- One low finding, mitigated. The sticky id stays in browser memory. See `security-report.md`.

## Run evidence

- A browser probe deleted two stickies, then imported a file that brought back the second.
- On the new code, one Ctrl+Z restored the first sticky. The live region and focus named it.
- A second delete and undo stayed in step.
- On the old code, the same Ctrl+Z restored the first sticky but announced and focused the second.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 4 edits. The agent applied the same wording fix to one code comment. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
