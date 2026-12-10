---
title: "Acceptance Evidence - 0000015-same-runner-frame-time-gate"
summary: "Checks, security, and execution results that support acceptance."
---
# Acceptance Evidence - 0000015-same-runner-frame-time-gate

**Decision:** accepted by the agent. All three criteria pass. The security review holds no critical or high finding.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. No dependency changed. |
| Semantic coverage | pass. Each criterion maps to a test below. |
| Lint | pass |
| Typecheck | pass |
| Tests | pass. The clean clone passed 772 and skipped 62. The skipped tests need PostgreSQL. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline held none. |

The run took 1 rework cycle. A realm edit put two redirect URIs in one entry, and Keycloak refused to start.

## Coverage

| Criterion | Test |
|-----------|------|
| AC-1 | `src/e2e/perf/pairedGate.test.ts:8`, `:15`, `:21`, `:30`, `:37`, `:44`, and `:58` |
| AC-2 | `src/e2e/perf/report.test.ts:79` |
| AC-3 | `src/e2e/perf/pairedGate.test.ts:51` and `src/e2e/perf/report.test.ts:93` |

## Security

- Overall risk: low. Three low findings and one informational finding, none open. See `plan/current/security-report.md`.

## Execution

- The paired suite ran locally against `origin/main`. Head median 0.2277 ms, base median 0.2278 ms, paired ratio 1.000. It passed.
- The suite with no base ran the stored gate alone, named the reason in the report, and passed.
- The CI base checkout steps run only on GitHub Actions. The PR run verifies them.

## Docs edit pass

- Eleven docs changed. A subagent fixed 8 lines in 6 docs over 1 cycle. `prose-check.mjs` exited 0.
