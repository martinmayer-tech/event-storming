---
title: "Acceptance Evidence - 0000047-canvas-file-round-trip"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000047-canvas-file-round-trip

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/canvas-web/test/canvas-json-controls.test.tsx:188`, block "0000047 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1061 passed, 1 skipped, 0 failed. Baseline: 1059 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-2: in Chromium, the page imported a file of 6,032,569 bytes and 2,432,569 characters. It added 3600 stickies.
- REQ-001 AC-1: the export of that canvas downloaded and held all 3600 stickies.
- Not verifiable: the Firefox and Safari download, because this container has Chromium only.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
