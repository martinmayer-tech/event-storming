# Security report (0000124)

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| Agent tokens issued during the run | `src/e2e/perf/load.ts` | Low | Tokens expire after 1 day and the server is memory-only, so they end with the run. |
| Environment counts drive client numbers | `src/e2e/perf/load.ts` `checkLoadOptions` | Low | Whole-number range checks, agents capped at 20. |
| Report files on disk | `src/e2e/perf-report/` | Low | Git ignores the folder. Reports hold counts and times only. |

Overall risk: low. The suite is test-only and never ships. No critical or high finding.
