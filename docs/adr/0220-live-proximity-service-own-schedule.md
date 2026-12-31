---
title: "ADR 0220: The live proximity service updates on its own schedule"
summary: "The app declares the proximity contracts it supports in proximity.contract.json: one major version and a minimum. The live service updates as the proximity guide says. The guide and compose.sh check that the live contract lies in the range, and never move the service back."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0220 - The live proximity service updates on its own schedule

**Decided by:** human and agent. On 2026-12-31 the human chose that the live proximity service updates on its own schedule, as the proximity session proposed. The agent chose the check below.
**Date:** 2026-12-31

## Context

ADR-0213 made the commit in `docker-compose.yml` the only version of the proximity service. The server guide checked out that commit in `/srv/proximity`, and moved the service with each app update.

The proximity repository now versions its contract (its ADR-0108). A service of contract 1.x works with every SDK of contract 1.y where y is the same or lower. The service may also serve other apps, which then hold it to their own pins. One service can't follow the pins of several apps.

## Decision

- `proximity.contract.json` declares the contracts that the app supports: major version 1, from 1.1.0. It is the one place that names the range.
- The pin chooses the SDK in `vendor/`, and the service that local runs, tests, and CI start. It is the oldest service that this app supports, the commit of the minimum contract.
- The live service updates on its own schedule, as "Update" in `deploy/shared-server/README.md` of the proximity repository says.
- `deploy/server/check-proximity.sh [git ref]` checks that the live service fits the SDK of a version of the app. The sync server asks `GET /api/v1/me` with its own backend token, from inside its container. The answer names the contract.
- The service fits when its contract has the range's major version, and the minimum or a higher minor. A service before 0.89.0 names no contract, so it fails the check. A version of the app from before the file takes its SDK's `proximityContract` as the minimum.
- The check exits 3 when it can't ask: voice is off, or the sync server isn't running. A repo test keeps the SDK's own contract inside the range.
- `compose.sh up` runs the check while the settings hold a `PROXIMITY_PUBLIC_URL`. It refuses to start a version whose range the live service misses, and names the fix. `PROXIMITY_CHECK=skip` overrides it. Without voice, the check never runs.
- "Turn on voice and chat" clones the proximity repository and follows its guide, then runs the check. "Update the app" runs the check against `origin/main` before the pull. If the check fails, the person updates the service first.
- The app guide never moves a newer service back to an older commit. An undo of the app leaves the service as it is.
- The joint install job keeps the service at the pin, so CI tests the oldest service that the app supports. It ends with the check.
- A repo test runs the script in a scratch repository with a fake `compose.sh`. It covers each answer:
  - a fit, an older minor, and another major
  - no contract, a failed call, voice off, and a stopped sync server

## Alternatives

| Option | Why not |
|--------|---------|
| Keep the pin as the only live version | A service that serves several apps can't follow each app's pin |
| Check from the person's own computer | It needs a token on that computer, and the backend's secret stays on the server |
| Ask the public chat host | The token route of Keycloak is private to the Compose network, and the sync server reaches the service directly |
| Test the newest service in CI | The app supports a range. The oldest one is where an app's use of a new feature would break |

## Consequences

- An app update no longer touches `/srv/proximity`. The person updates the service when its own guide says.
- A pin move that needs a newer contract minor tells the person to update the service before the app.
- An app whose SDK needs a newer contract than the live service shows the gap before the pull, not after.
