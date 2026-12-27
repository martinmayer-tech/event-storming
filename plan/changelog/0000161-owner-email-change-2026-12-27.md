# Changelog (0000161-owner-email-change, 27 Dec 2026)

**Feature:** Owner email change
**Version:** 0.28.0
**PR:** [#177](https://github.com/martinmayer-tech/event-storming/pull/177)

## What changed

- An Owner renames another Owner at once (ADR-0176).
- A new address for an Owner waits three days. The old address gets an email with a link that blocks the change.
- The team page shows the date on the row. A new page at `/team/block-email-change` takes the link, signed out.

## Why

The human wanted an Owner to keep control of their own address.

## Deviations

None

## Validation results

- sync-server: 526 passed. canvas-web: 458 passed.

## Skipped phases

None
