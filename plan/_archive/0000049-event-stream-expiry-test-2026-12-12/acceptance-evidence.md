---
title: "Acceptance Evidence - 0000049-event-stream-expiry-test"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000049-event-stream-expiry-test

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/sync-server/test/events.test.ts:458`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1064 passed, 1 skipped, 0 failed. Baseline: 1064 passed, 1 skipped. |
| Playwright | First run 39 passed and 1 failed in `chat.spec.ts:125`. Three reruns passed 40. Row 0000051 covers the race. |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No finding. The change touches one test. See `security-report.md`.

## Run evidence

- REQ-001 AC-1: 10 of 10 runs passed, each signed at least 900 ms into a clock second.
- REQ-001 AC-2: each run got the 4401 close. The old 1-second token, signed late, held 97 ms of life.

## Search evidence

- No program reported missing.

## Docs edit pass

- 3 changed docs, inline, 0 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
