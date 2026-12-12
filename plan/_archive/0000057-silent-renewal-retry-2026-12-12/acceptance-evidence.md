---
title: "Acceptance Evidence - 0000057-silent-renewal-retry"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000057-silent-renewal-retry

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 to AC-3 at `src/canvas-web/test/link-state.test.ts:340`, `:349`, `:374`, and `:389`. REQ-002 AC-1 and AC-2 at `src/canvas-web/test/auth.test.tsx:215` and `:224`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1089 passed, 1 skipped, 0 failed. Baseline: 1079 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- Two low findings, both mitigated. The sync server still checks every token. See `security-report.md`.

## Run evidence

- With the token endpoint refusing connections, the old code replaced the canvas with "Your sign-in has expired."
- The new code kept the canvas with the status "Offline", and tried the endpoint 3 times.
- Once the endpoint returned, the new code read "Connected" within 2,319 ms, with no reload.
- REQ-002 AC-1 rests on the unit tests. The browser check did not end a Keycloak session.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent review cycle, 7 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
