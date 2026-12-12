---
title: "Acceptance Evidence - 0000073-share-panel-refresh"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000073-share-panel-refresh

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/canvas-web/test/share-panel.test.tsx:563`, AC-2 at `:586`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1147 passed, 1 skipped, 0 failed. Baseline: 1145 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 4 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- In the browser, a refused **Withdraw** reloaded the access list. The stale invite left, and Bob showed as an editor.
- In the browser, a refused **Revoke** reloaded the token list and showed "That agent token no longer exists."
- Old code kept the stale invite and the stale token after each refusal.

## Search evidence

- No program reported missing.

## Docs edit pass

- 7 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
