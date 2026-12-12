---
title: "Acceptance Evidence - 0000035-tutorial-progress-rate-limit"
summary: "The checks, security findings, and run evidence behind the agent's acceptance."
---
# Acceptance Evidence - 0000035-tutorial-progress-rate-limit

**Decision:** accepted by the agent.

## Checks

| Check | Result |
|-------|--------|
| Coverage | REQ-001 AC-1 and AC-2 in `src/sync-server/test/tutorial-progress-api.test.ts`. REQ-001 AC-2 and AC-3 in `src/sync-server/test/rate-limit.test.ts`. REQ-002 AC-1 and AC-2 in `src/canvas-web/test/tutorial-progress-sync.test.ts`. |
| Lint | pass |
| Typecheck | pass |
| Tests, clean clone | 1021 passed, 1 skipped, 0 failed. Baseline: 1012 passed, 1 skipped. |
| Playwright | 40 passed |
| Archetype gates | none installed |
| Self-corrections | 1: a strict index type in `rateLimit.ts` failed the type check. The sweep now checks for `undefined`. |

## Security

- No critical or high finding. The medium flood finding is now mitigated. See `security-report.md`.

## Run evidence

- REQ-001: 20 PUTs answered 204 and the 21st 429 `rate-limited`. Another canvas, and the same canvas after 10 s, answered 204.
- REQ-002: in Chromium a refused PUT went again after 10,029 ms with the latest step.
- Not verifiable: none.

## Search evidence

- No program reported missing.

## Docs edit pass

- 10 changed docs, 1 cycle, 2 edits. One edit fixed a false rate claim in ADR-0049. Final `prose-check.mjs` exit code 0.
