---
title: "Acceptance Evidence - 0000085-view-centre-chat-limit"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000085-view-centre-chat-limit

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/viewport.test.ts:155`, AC-2 at `:166`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1178 passed, 1 skipped, 0 failed. Baseline: 1176 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, the old view centre at x = 10000006400 got 400 on chat send and list.
- The new view centre reads x = 1e10. The send got 201, and the list returned the message.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0 on the 6 Markdown files. `docs-check.mjs check` exit code 0.
- The pass moved an ADR cite off the chat memory row. The agent then cited ADR-0101 on the view state instead.
