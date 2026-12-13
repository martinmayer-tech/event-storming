---
title: "Acceptance Evidence - 0000101-token-rate-limit-doc"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000101-token-rate-limit-doc

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/e2e/repo/agent-doc-limits.test.ts:23`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1202 passed, 1 skipped, 0 failed. Baseline: 1201 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 0 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- One agent token got 429 `rate-limited` on its 11th chat message within 10 s.
- The guard failed on the old docs and passes on the new docs.

## Search evidence

- No program reported missing.

## Docs edit pass

- 8 changed docs, 1 subagent, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
