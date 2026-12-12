---
title: "Acceptance Evidence - 0000051-chat-spec-position-race"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000051-chat-spec-position-race

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 in `src/e2e/tests/chat.spec.ts:146`. AC-2 through the waits at `chat.spec.ts:79` and `voice.spec.ts:66`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1066 passed, 1 skipped, 0 failed. Baseline: 1066 passed, 1 skipped. |
| Playwright | 40 passed. The chat and voice specs passed 10 of 10 with `--repeat-each 5`. |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No finding. The change touches two browser specs. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: with the renderer held for 4 s, Carol's message lay 1,200 units right of Alice's.
- REQ-001 AC-2: without the wait, the same probe failed with 2 rows in Carol's chat. With the wait, it passed.

## Search evidence

- No program reported missing.

## Docs edit pass

- 4 changed docs, 1 subagent review cycle, 7 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
