---
title: "ADR 0229: CI lanes stay as they are"
summary: "ci-lanes.mjs measure on 2026-12-31 found no job worth moving to a nightly lane, so every job stays on each pull request."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0229 - CI lanes stay as they are

**Decided by:** agent. The pack checks whether a CI job should move to a nightly lane. The agent recorded the verdict.
**Date:** 2026-12-31

## Context

The pack can move slow CI jobs to a nightly workflow. The repository has no `nightly.yml` and no ADR on CI lanes, so each bundle measured again.

## Options

1. Keep every job on each pull request. Chosen.
2. Move the browser matrix to a nightly lane. Rejected, because it saves no time while the jobs run in parallel.

## Decision

- `node ravintio-north-star/scripts/ci-lanes.mjs measure` on 2026-12-31 said "Move nothing", with a saving of 0.0 minutes.
- Every job stays on each pull request and each push to `main`.
- A later bundle measures again only when a job grows past 20 minutes or the workflow gains a job that runs alone.

## Consequences

- Each pull request keeps every check before merge.
- The new "Update and rebuild rehearsal" job runs beside the others, so it adds no wall clock time unless it becomes the longest.
