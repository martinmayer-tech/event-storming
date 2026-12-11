# Acceptance evidence - 0000022 shorter Performance gate

## Checks

| Check | Result |
|-------|--------|
| Lint and typecheck, clean clone | pass |
| Full suite with PostgreSQL, clean clone | 846 passed, 0 failed, 1 skipped |
| `src/e2e/perf/pairedGate.test.ts` | 11 passed |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0.

## Security

Overall risk: low. No critical or high finding.

- S-001 (informational): `.github/workflows/ci.yml` starts Keycloak earlier, with no new secret or permission.
- S-002 (low, accepted): 5 paired runs per side make the ratio noisier. A regression must still fail both frame-time checks.

## Execution

| Criterion | Outcome |
|-----------|---------|
| AC-1: 5 head and 5 base scenarios | verified. Local `perf:ci` took 216 s, against 389 s on PR #20. Paired ratio 1.036. |
| AC-2: 9 sync rounds and a head top-up | verified. A forced base failure gave 9 head runs and 9 sync rounds. |
| AC-3: job under 5 minutes | pending. The PR's CI run settles it before merge. |

Not verifiable: none. Missing programs: none.

## Docs edit pass

- Changed docs: ADR-0033, the ADR-0009, ADR-0010, and ADR-0027 revisions, 3 system docs, and 3 `e2e` docs.
- Cycles: 1. Final `prose-check.mjs` exit code: 0.
