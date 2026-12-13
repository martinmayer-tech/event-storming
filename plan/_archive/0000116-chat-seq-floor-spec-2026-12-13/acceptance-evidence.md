---
title: "Acceptance Evidence - 0000116-chat-seq-floor-spec"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000116-chat-seq-floor-spec

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/chat-store.test.ts:189`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1235 passed, 1 skipped, 0 failed. Baseline: 1234 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- Two low findings. The spec fix mitigates one, and ADR-0054 accepts the other. Overall risk is low. See `security-report.md`.

## Run evidence

- An unused canvas listed cursor 5 after the sweep dropped a canvas with 5 messages. Its first message got `seq` 6.
- The spec descriptions of `seq` and `cursor` state the floor and cite ADR-0054.
- The guard test failed on the old spec and passes on the fixed spec.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 5 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
