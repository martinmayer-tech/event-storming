---
title: "Acceptance Evidence - 0000100-api-index-listen-host"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000100-api-index-listen-host

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/e2e/repo/api-index-host.test.ts:26`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1201 passed, 1 skipped, 0 failed. Baseline: 1200 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- A started server listened on `0.0.0.0` and answered `GET /health` on a non-loopback address.
- The guard failed on the old index text and passes on the new text.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 2 cycles, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
