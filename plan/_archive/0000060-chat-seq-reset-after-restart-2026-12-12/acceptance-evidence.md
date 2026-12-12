---
title: "Acceptance Evidence - 0000060-chat-seq-reset-after-restart"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000060-chat-seq-reset-after-restart

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/chat-panel.test.tsx:303` and `:323`. AC-2 at `:340`. The same-run case at `:359`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1106 passed, 1 skipped, 0 failed. Baseline: 1102 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- Two low findings, both mitigated. Only the sync server sends a push, and a reset reloads the real rows. See `security-report.md`.

## Run evidence

- The agent restarted a real memory sync server under an open Chat panel, then sent a message.
- The old code kept 3 stale rows and never showed the new message.
- The new code showed the new message alone.
- REQ-001 AC-2 is `not-verifiable` live. It needs a second member to send during the cut. The panel test covers it.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
