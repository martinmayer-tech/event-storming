# Changelog (0000139-web-security-headers, 19 Dec 2026)

**Feature:** Browser security headers
**Version:** 0.24.91
**PR:** [#142](https://github.com/martinmayer-tech/event-storming/pull/142). The north-star skill sets the link in its post-merge commit.

## What changed

- Every response from the page image carries a Content Security Policy, `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` (ADR-0155).
- The policy names the sync server and the identity provider from the build settings. `VITE_CONNECT_ORIGINS` adds more.
- The browser tests run on the built page under the policy, in three engines.

## Why

An injected script could have read the access token and sent it to any server.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,313 passed, 0 new failures, 1 inherited.
- a real browser signed in and edited a canvas under the policy with nothing blocked. It refused an inline script, a string timer, and another server.

## Skipped phases

None
