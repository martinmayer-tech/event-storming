---
title: "Acceptance Evidence - 0000045-share-panel-fresh-list"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000045-share-panel-fresh-list

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/canvas-web/test/share-panel.test.tsx:359`, block "0000045 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1056 passed, 1 skipped, 0 failed. Baseline: 1053 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical or high finding. One low finding, mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: in Chromium, the reopened panel showed "Loading members" with no list and no **Withdraw** button.
- REQ-001 AC-2: the fresh list then showed without the withdrawn email. axe-core found 0 blocking violations.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 3 edits, 1 reverted. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
