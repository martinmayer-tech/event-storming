---
title: "Acceptance Evidence - 0000043-remote-delete-edit-focus"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000043-remote-delete-edit-focus

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/canvas-web/test/edit-move-delete.test.tsx:296`, block "0000043 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1052 passed, 1 skipped, 0 failed. Baseline: 1049 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical or high finding. One low finding, mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: in two Chromium browsers, a delete from browser B closed the form in browser A. Focus moved to the next **Edit** button, and the live region named the sticky.
- REQ-001 AC-2: with no next sticky, focus moved to **Sticky text**. Focus on **Sticky kind** stayed there.
- axe-core found 0 serious or critical violations after the remote delete.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
