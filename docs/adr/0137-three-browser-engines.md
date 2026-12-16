---
title: "ADR 0137: Three browser engines"
summary: "The end-to-end suite runs in Chromium, Firefox, and WebKit."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0137 - Three browser engines

**Feature:** 0000123-playwright-browser-coverage
**Decided by:** agent
**Date:** 2026-12-15T23:56:12Z

## Context

The suite ran in Chromium only. A probe in Firefox and WebKit failed 13 of 80 tests. Twelve failures came from the test setup. One came from the app: in Firefox, Tab stays on the Canvas view.

## Decision

- The config adds `firefox` and `webkit` projects. The `chromium` project alone sets the fake media flags.
- The two tests that need a fake microphone run in Chromium only, with a skip that names the reason.
- The offline test also cuts the socket, because only Chromium closes it on `setOffline`.
- The keyboard test brings the owner window to the front. In Firefox it carries `test.fail` until roadmap row 0000126 fixes the Tab trap.
- The pan test drags from whole pixels, once the page stops scrolling.
- CI installs all three browsers.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Chromium only, documented | No CI cost | Firefox and Safari faults stay unseen | The goal asks for browser coverage |
| Firefox fake media prefs for voice | One more engine for voice | No test tone, so the listener check fails | The voice step needs a heard tone |
| A separate weekly job for the new engines | Fast PR runs | A fault reaches main first | Merges run with no human gate |

## Consequences

**Positive:**
- A Firefox or WebKit fault fails the PR.

**Negative:**
- The end-to-end job runs about 4 minutes longer.
