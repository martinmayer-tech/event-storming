# Security Report - 0000123-playwright-browser-coverage

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| CI downloads two more browser builds | `.github/workflows/ci.yml` | Low | The pinned Playwright 1.63.0 names each build and checks its download |
| The agent allowed two download hosts in the session network | Environment `dev` | Low | Both hosts serve only Playwright browser builds |

- Injection points: none. The change touches tests and CI only.
- Credential handling: unchanged. The tests use the test realm users.
- Path traversal: none.
- Dependency risk: no new package. Firefox and WebKit ship with the pinned Playwright.
- Data exposure: none.

## Risk register

- R-001 open: a new engine may add flaky timing. CI keeps 1 retry.
- R-002 open: the end-to-end job runs longer.

## Overall

Low. No critical or high finding.
