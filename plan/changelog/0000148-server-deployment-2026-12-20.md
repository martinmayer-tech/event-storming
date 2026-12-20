# Changelog (0000148-server-deployment, 20 Dec 2026)

**Feature:** Deployment files for one server
**Version:** 0.24.100
**PR:** [#157](https://github.com/martinmayer-tech/event-storming/pull/157). The north-star skill sets the link in its post-merge commit.

## What changed

- `deploy/server` runs the whole app on one Linux server, with certificates, sign-in, and daily backups (ADR-0165).
- Scripts write the settings, add and remove people, and restore a backup.
- `pnpm rehearse` now tests these same files.
- The usability plan names the server guide, because `docker compose up` alone serves one machine only.

## Why

Remote people could not use the app. The person who deploys had to build the proxy, the sign-in service, and the backups alone.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,355 passed, 0 new failures, 0 inherited.
- The server files ran on one machine with two browsers, a voice call over the relay, and a restore. No test ran on a public server.

## Skipped phases

None
