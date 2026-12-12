---
title: "Acceptance Evidence - 0000082-chat-body-cap"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000082-chat-body-cap

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/chat-api.test.ts:238`, AC-2 at `:253`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1170 passed, 1 skipped, 0 failed. Baseline: 1168 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 3 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, 500 emoji escaped as `\uXXXX` took 6023 bytes and got 201.
- The old code answered the same body with `400 body-too-large`.
- An 8333-byte body still gets `400 body-too-large`.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 2 cycles, 1 edit. Final `prose-check.mjs` exit code 0 on the 8 Markdown files. `docs-check.mjs check` exit code 0.
- `openapi.yaml` holds 66 prose-check breaches when the check reads it as prose. `origin/main` holds the same 66, and the 2 new lines add none.
