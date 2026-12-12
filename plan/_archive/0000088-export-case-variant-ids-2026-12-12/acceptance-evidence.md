---
title: "Acceptance Evidence - 0000088-export-case-variant-ids"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000088-export-case-variant-ids

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 at `src/board-model/test/canvas-json.test.ts:460`, AC-2 at `:474`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1184 passed, 1 skipped, 0 failed. Baseline: 1182 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1 |

## Security

- No critical, high, or medium finding. Overall risk is low. See `security-report.md`.

## Run evidence

- With a real server, the old export of a case-variant pair failed to import with 400 `invalid-canvas-file`.
- The new export holds one sticky, and its import answers 200.

## Search evidence

- No program reported missing.

## Docs edit pass

- 6 changed docs, 1 subagent, 1 cycle, 3 edits. Final `prose-check.mjs` exit code 0 on the 6 Markdown files. `docs-check.mjs check` and `ship` exit code 0.
