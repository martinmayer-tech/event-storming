---
title: "Acceptance Evidence - 0000046-sign-out-failure"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000046-sign-out-failure

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/canvas-web/test/auth.test.tsx:223`, block "0000046 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1059 passed, 1 skipped, 0 failed. |
| Baseline | The first run lacked the test database and failed one flaky expiry test. Roadmap row 0000049 covers it. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical or high finding. Two low findings: one mitigated, one open as roadmap row 0000050. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: in Chromium, a blocked storage removal made sign-out fail. The menu showed the alert beside an enabled **Sign out** button.
- REQ-001 AC-2: after the block lifted, a retry left for Keycloak and came back to `/`. axe-core found 0 blocking violations.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
