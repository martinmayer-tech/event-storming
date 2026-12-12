---
title: "Baseline Failures - 0000046-sign-out-failure"
summary: "Suites that failed on the base commit before this run."
---
# Baseline failures

- `src/sync-server/test/events.test.ts`, "AC-3: an expired OIDC token closes the stream with 4401". It failed once with "refused with 401".
  - The test signs a token with a 1-second expiry. Near the end of a clock second, the token expires before the stream opens.
  - That first baseline ran without the test database, so it also skipped 63 tests.
  - The rerun with the database passed. Roadmap row 0000049 gives the token a margin.
