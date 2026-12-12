---
title: "Acceptance Evidence - 0000039-chat-length-counter"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000039-chat-length-counter

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 to AC-3 in `src/canvas-web/test/chat-panel.test.tsx`, block "0000039 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1038 passed, 1 skipped, 0 failed. Baseline: 1035 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical or high finding. One low finding, mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: in Chromium, 498 code points with two emoji read "2 characters left".
- REQ-001 AC-2: 510 characters read "10 characters over", with `aria-invalid="true"`.
- REQ-001 AC-3: **Send** showed the error, and the field description named it. axe-core found no violation.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
