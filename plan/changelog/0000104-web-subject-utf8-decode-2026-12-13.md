# Changelog (0000104-web-subject-utf8-decode, 13 DEC 2026)

**Feature:** Web subject UTF-8 decode
**Version:** 0.24.59 (canvas-web 0.24.31)
**PR:** [#106](https://github.com/martinmayer-tech/event-storming/pull/106). The north-star skill sets the link in its post-merge commit.

## What changed

- canvas-web decodes the access token payload as UTF-8 before it reads the `sub` claim. ADR-0120 records the rule.
- The canvas-web contracts state the decode.

## Why

`atob` gives one character per byte, so a non-ASCII subject read as Latin-1. The local copy took a wrong database name. A subject of 200 "é" characters got no copy at all.

## Deviations

None.

## Validation results

- The clean clone passed 1205 tests and skipped 1. Playwright passed 40.
- A module probe read "jösé", "用户-42", and 200 "é" characters back unchanged.

## Skipped phases

None.
