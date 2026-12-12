---
title: "Acceptance Evidence - 0000040-chat-store-pruning"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000040-chat-store-pruning

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 to AC-3 in `src/sync-server/test/chat-store.test.ts`, block "0000040 REQ-001". |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1043 passed, 1 skipped, 0 failed. Baseline: 1038 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1: an unknown canvas first answered cursor 0, and an existing test caught the cursor going back. It now answers the sequence floor. |

## Security

- No critical or high finding. Two low findings, both mitigated. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: 20,000 canvases took about 9.3 MiB. After 24 h, one sweep dropped all of them in 10.3 ms.
- REQ-001 AC-2: over HTTP, the 11th send in 10 s answered 429. Idle senders left at the next send.
- REQ-001 AC-3: a new message on a dropped canvas took a `seq` above every earlier one.
- The 24 h age cap ran on a fake clock in the real store module, because no live run can wait 24 h.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 cycle, 9 edits. The agent then fixed 3 facts the pass flagged.
- Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
