---
title: "ADR 0221: CI tests both ends of the proximity range, and a daily workflow bumps the SDK"
summary: "The joint install runs at the pin, the oldest supported service, and at the newest proximity release of the same major contract. A daily workflow moves vendor/ to that release's SDK, runs CI by dispatch, and merges on green. A newer major opens an issue."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0221 - CI tests both ends of the proximity range, and a daily workflow bumps the SDK

**Decided by:** human and agent. On 2026-12-31 the human approved the design: a declared contract range, CI at both ends of it, and automatic SDK bumps. The proximity session set the release rules. The agent chose the details below.
**Date:** 2026-12-31

## Context

ADR-0220 lets the live proximity service update on its own schedule, inside the range of `proximity.contract.json`. CI still tested one service, the pin. A newer release of the same major version could break the app, and nothing would show it until a live server ran it. The SDK in `vendor/` also moved only by hand.

The proximity repository makes no tags or GitHub releases. A release is the first commit on its main where `version` in `product.yml` changes. Its contract is `info.version` in `contract/openapi.yaml`.

## Decision

- `deploy/proximity/release.mjs` reads the releases of proximity main through the public GitHub API. A release counts only after the push run of its "App CI" on main passed. It prints the newest release of the range's major version, and a newer major release if one exists. `of <contract>` prints the first release of a contract minor.
- A CI job, **Newest proximity release**, resolves the newest release on each run. It never fails on a newer major, so the oldest end still runs.
- The joint install runs twice, as a matrix: `oldest` at the pin, and `newest` at the resolved release. Each image sits in the CI cache under its commit. The `newest` end fails with a plain reason when a newer major exists, or when no release qualifies.
- `proximity-full-path.spec.ts` and the other browser specs run at the pin only. The joint install already checks the newest service end to end.
- The SDK stays one exact build in `vendor/`, with the lockfile.
- The workflow **Proximity SDK bump** runs daily at 00:00 UTC, and by hand. A Claude Code task checks its result at 5am. If the newest release differs from `vendor/`, it builds the SDK at that commit and runs `deploy/proximity/bump-sdk.mjs`. That script does these things:
  - It replaces the file in `vendor/` and its path in `src/canvas-web/package.json`.
  - It raises the patch version of canvas-web, and the product version follows.
  - An SDK may need a newer contract minor than the range allows. The script then raises the minimum, and moves the pin to the first release of that minor.
- The workflow opens a pull request on `feat/proximity-sdk-<version>`. It then dispatches CI on the branch, waits for the run, and squash-merges when it passes. After the merge it dispatches CI on main. A failed run leaves the pull request open with a comment.
- A newer major release opens one issue, not a pull request.

## Alternatives

| Option | Why not |
|--------|---------|
| Repository auto-merge | The repository allows none, and main has no required checks, so auto-merge would merge before CI |
| A personal access token or a GitHub App | It adds a secret, and the human asked for none. `workflow_dispatch` is the one event that GITHUB_TOKEN may start |
| `repository_dispatch` from the proximity repository | The proximity session chose the daily schedule instead |
| Test every release in the range | The ends cover the oldest service and the newest. A release between them that breaks the app would break the newest too, or be fixed by it |

## Consequences

- The RAVINTIO pipeline runs on `pull_request` only, so it skips a bump. The workflow runs the prose check and the backlog index check itself before it opens the pull request.
- A newer major release turns the `newest` end of the joint install red on every pull request, until a person moves the app.
- A bump that raises the minimum makes `compose.sh up` refuse on a live server whose service is older. The person updates the service first, as ADR-0220 says.
