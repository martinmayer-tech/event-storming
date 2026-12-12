# Changelog (0000047-canvas-file-round-trip, 12 DEC 2026)

**Feature:** Canvas file round trip
**Version:** 0.24.5 (canvas-web 0.24.5)
**PR:** [#49](https://github.com/martinmayer-tech/event-storming/pull/49). The north-star skill sets the link in its post-merge commit.

## What changed

- Export clicks its download link inside the document, and revokes the object URL 40 s later.
- Import refuses a file before the read only above 15 MiB, 3 bytes per allowed character. The 5 MiB character check stays.
- ADR-0063 records the decision.

## Why

Export revoked its URL before some browsers start a download. Import compared bytes with a character limit, so it refused non-Latin files that export wrote.

## Deviations

None.

## Validation results

- The clean clone passed 1061 tests and skipped 1. Playwright passed 40.
- In Chromium, a 6 MB file of Japanese text imported 3600 stickies, and its export held all 3600.

## Skipped phases

None.
