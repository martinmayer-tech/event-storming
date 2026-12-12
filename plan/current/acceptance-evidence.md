---
title: "Acceptance Evidence - 0000059-canvas-web-coverage-counts"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000059-canvas-web-coverage-counts

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 by the clean-clone suite counts. REQ-001 AC-2 and REQ-002 AC-2 at `src/e2e/repo/coverage-counts.test.ts:149`. REQ-002 AC-1 at `:123` to `:144`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1102 passed, 1 skipped, 0 failed. Baseline: 1096 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 4 |

## Security

- One low finding, mitigated. The guard reads repo files in tests only. See `security-report.md`.

## Run evidence

- The clean clone counted board-model 250, sync-server 335, agent-mcp 111, canvas-web 347, and e2e 60. Each doc Total matches.
- On the `origin/main` docs, the guard failed with 6 problems: 3 splits, 1 Playwright total, and 2 missing file rows.
- On the corrected docs, the guard passed 6 of 6.

## Search evidence

- No program reported missing.

## Docs edit pass

- 9 changed docs, 1 subagent, 1 cycle, 6 edits. Final `prose-check.mjs` exit code 0. `docs-check.mjs check` exit code 0.
