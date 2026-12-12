# Changelog (0000068-reinvite-keeps-streams, 12 DEC 2026)

**Feature:** Re-invite keeps streams
**Version:** 0.24.23 (sync-server 0.18.7)
**PR:** [#70](https://github.com/martinmayer-tech/event-storming/pull/70). The north-star skill sets the link in its post-merge commit.

## What changed

- A re-invite with the member's current role answers 200 with the member body. It closes nothing and writes no `role-changed` log line.
- `closeConnections` now carries a close cause. A role change closes Yjs connections, so they reconnect with the new role.
- Event streams ignore a role-change close, because every role reads the same stream. Revocation and removal still close them with 4401.
- ADR-0084 records the decision.

## Why

An owner who re-sent an invite to a member dropped that member's connections and any agent event feed. A REST read with the same token still worked, so the feed loss had no cause the member could see.

## Deviations

- The docs edit pass corrected the contract. The route never records history, so the note now names the skipped log line.

## Validation results

- The clean clone passed 1134 tests and skipped 1. Playwright passed 40.
- A probe on new and old code checked the feed through a same-role re-invite, a role change, and a removal.

## Skipped phases

None.
