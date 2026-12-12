---
title: "Acceptance Evidence - 0000080-chat-restart-catch-up"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000080-chat-restart-catch-up

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/chat-panel.test.tsx:430`, AC-2 at `:453`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1166 passed, 1 skipped, 0 failed. Baseline: 1164 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server on the memory store, the server restarted, and the new run took 3 messages.
- The old code showed "old one", "old two", and "new three". The new code showed the 3 new messages only.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 6 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.

## Deviation

- The run restored the line style of `HistoryPanel.tsx` and `history-panel.test.tsx`. PR #81 had rewrapped them. A prettier comparison shows the same tokens as `main`.
