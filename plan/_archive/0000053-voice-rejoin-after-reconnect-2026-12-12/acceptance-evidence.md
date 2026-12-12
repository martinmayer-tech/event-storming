---
title: "Acceptance Evidence - 0000053-voice-rejoin-after-reconnect"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000053-voice-rejoin-after-reconnect

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 at `src/canvas-web/test/voice-manager.test.ts:419` and `:431`. REQ-002 AC-1 at `:452`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1070 passed, 1 skipped, 0 failed. Baseline: 1067 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No finding. The rejoin reuses `voice-join`, and the microphone now stops on a stop. See `security-report.md`.

## Run evidence

- REQ-001: a server-side close of Bob's link left him out of voice for good on the old code. On the new code, both browsers relinked within 1,494 ms.
- REQ-002: a failed sign-out showed "Voice is unavailable" and removed **Leave voice**. The near browser's list emptied.
- axe-core found no serious or critical violation on the stopped page.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent review cycle, 8 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
