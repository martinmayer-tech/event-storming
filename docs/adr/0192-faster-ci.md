---
title: "ADR 0192: Faster CI"
summary: "The end-to-end tests run one job per browser at the same time, and a pull request that changes only records and docs skips the app jobs. A summary check keeps the old End-to-end tests name."
status: "accepted"
component: "ci"
version: "0.1.0"
---
# ADR-0192 - Faster CI

**Decided by:** the human asked for faster CI on 2026-12-28. The agent chose the design.
**Date:** 2026-12-28

## Context

Each bundle of the nineteenth goal waits on two CI runs. The end-to-end job took about 10 minutes, because it ran Chromium, Firefox, and WebKit one after another. A records pull request changes only `plan/` and docs files, yet it still ran every app job.

## Decision

- A first job, **Changed files**, lists the files a pull request changes. If every file sits under `plan/` or `docs/`, or ends in `.md`, the app jobs skip.
- A push to `main` always runs every job.
- The end-to-end tests run as three jobs, one per browser, at the same time. Each installs only its own browser.
- The team API test against Keycloak runs once, beside Chromium.
- A summary job keeps the name **End-to-end tests**. It fails if any browser job fails, and passes when the app jobs skip.

## Consequences

- A feature pull request waits about 6 minutes for the end-to-end tests, down from about 10.
- A records pull request finishes in about a minute.
- `ci-wait` counts a skipped job as a pass, so the pipeline scripts need no change.
- Each browser job starts its own Keycloak and servers, so CI uses more runner minutes in total.
