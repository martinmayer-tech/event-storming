---
title: "Acceptance Evidence - 0000114-agent-name-email-refused"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000114-agent-name-email-refused

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/sync-server/test/agent-tokens.test.ts:346` and `src/sync-server/test/agent-api.test.ts:280`. AC-2 at `src/sync-server/test/agent-tokens.test.ts:353`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1229 passed, 1 skipped, 0 failed. Baseline: 1227 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 2 |

## Security

- One medium finding, mitigated. Overall risk is low. See `security-report.md`.

## Run evidence

- Before the fix, a real server issued a token named `alice@example.com`, and presence and chat showed that name.
- After the fix, the same issue call got 400 and stored no token.
- The resolver test showed "Agent " plus the token id prefix for a stored name that holds `@`.
- Both store tests failed on the old code and pass on the fixed code.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 subagent, 1 cycle, 2 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` and `ship` exit code 0.
