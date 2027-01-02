---
title: "Acceptance evidence - 0000245-rich-text"
summary: "The checks, security findings, and execution evidence behind the acceptance of bundle 5."
---
# Acceptance evidence - 0000245-rich-text

## Checks

| Check | Result |
|-------|--------|
| Library audit | No library added |
| Semantic coverage | 18 of 18 criteria have a test named by requirement id |
| Lint | `eslint .` passes |
| Types | `tsc` passes in all five packages |
| Tests | 3,224 passed, 0 failed, 139 skipped for PostgreSQL and Keycloak. The first run failed the coverage count guard, and its fix reran the e2e repo tests |
| PostgreSQL | sync-server ran 863 tests on a throwaway PostgreSQL, 0 failed |
| Browser specs | 5 bundle tests and 15 older tests passed in Chromium |
| Archetype gates | None installed |

Self-corrections: 3, each in a `Rework:` line of the build log. The phone spec first closes the Stickies panel that covered the rail. The coverage docs now count the new test files. The docs edit pass reworded 27 sentences.

## Security

No open critical or high finding. The two high findings, a link preview that reaches an internal address and an upload that runs as a page, have mitigations that P3 observed. See `security-report.md`.

## Execution

- The agent verified 17 criteria by browser, HTTP, or MCP runs against a real sync server.
- REQ-003 AC-3, a redirect to a private address, is not-verifiable live. It needs a public host that redirects inward. `link-fetch.test.ts` covers it.
- See `verification-report.md`.

## Search evidence

No report named a missing program. `which pnpm` found nothing, so each package ran its suite through `node_modules/.bin`, and CI runs the clean clone suite. This Mac has no Firefox or WebKit build for Playwright, so CI runs both.

## Docs edit pass

Fourteen changed docs, 1 cycle, 27 sentences reworded, and `prose-check.mjs` exit 0.
