---
title: "Acceptance Evidence - 0000076-catch-up-token"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000076-catch-up-token

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/rest-token.test.ts:25`, AC-2 at `src/canvas-web/test/chat-panel.test.tsx:381`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1157 passed, 1 skipped, 0 failed. Baseline: 1150 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With real auth and a real server, a 33 s token expired during an outage. On return, the Chat panel showed the message sent during the outage.
- The old wiring sent the expired token. The server refused the catch-up with `invalid-token`, and the message never showed.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
