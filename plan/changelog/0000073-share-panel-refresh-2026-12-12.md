# Changelog (0000073-share-panel-refresh, 12 DEC 2026)

**Feature:** Share panel refresh
**Version:** 0.24.28 (canvas-web 0.24.23)
**PR:** [#75](https://github.com/martinmayer-tech/event-storming/pull/75). The north-star skill sets the link in its post-merge commit.

## What changed

- A refused invite, withdraw, or removal reloads the access list in the Share panel.
- A refused agent add or revoke reloads the token list.
- The refusal shows once the reload ends.
- ADR-0089 records the decision.

## Why

The panel reloaded its lists only after a change succeeded. A change often fails because the list is stale, such as a withdraw of an invite that the person already accepted. The stale row stayed, and each retry failed the same way.

## Deviations

- None.

## Validation results

- The clean clone passed 1147 tests and skipped 1. Playwright passed 40.
- A scratch browser spec checked a refused withdraw and a refused revoke on new and old code.

## Skipped phases

None.
