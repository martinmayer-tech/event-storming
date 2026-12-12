---
title: "Acceptance Evidence - 0000050-stopped-session-status"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000050-stopped-session-status

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 in `src/canvas-web/test/link-state.test.ts:279`. AC-2 in `src/canvas-web/test/canvas-page.test.tsx:215`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1066 passed, 1 skipped, 0 failed. Baseline: 1064 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical or high finding. Two low findings: one mitigated, one open as roadmap row 0000052. See `security-report.md`.

## Run evidence

- REQ-001 AC-1 and AC-2: in Chromium, a failed sign-out left the status line at "Not syncing" beside the alert.
- A retry then reached Keycloak.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
