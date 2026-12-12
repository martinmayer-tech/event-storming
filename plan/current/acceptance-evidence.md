---
title: "Acceptance Evidence - 0000041-undo-sticky-delete"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000041-undo-sticky-delete

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 to AC-3 in `src/canvas-web/test/delete-undo.test.tsx:52`, block "0000041 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1047 passed, 1 skipped, 0 failed. Baseline: 1043 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical or high finding. Two low findings, one mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: in two Chromium browsers, **Undo delete** restored the sticky with X 321, Y 123, and its note. Focus moved to **Edit**, and the live region named it.
- REQ-001 AC-2: Ctrl+Z in **Sticky text** restored nothing. Two presses on the page restored both stickies, latest first.
- REQ-001 AC-3: a delete from browser B and a local move left nothing to undo in browser A.
- axe-core found 0 serious or critical violations with **Undo delete** shown.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 4 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
