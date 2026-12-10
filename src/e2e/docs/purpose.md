---
title: "Purpose: E2E and Performance Suites"
summary: "Why the e2e package exists and what it checks."
status: "active"
version: "0.7.0"
---
# Purpose - E2E and Performance Suites

**Component:** e2e
**Type:** component-pack (Playwright and Vitest, Node.js 22)
**Feature:** 0000006-sync-resilience

## Summary

The e2e package drives real browsers against `sync-server` and `canvas-web`, with test users who sign in through Keycloak. It checks that the system works end to end, also through a cut link. It measures frame time and sync latency with 2,000 stickies, and the sync latency of 20 clients behind 50 ms of delay on each hop.

## Responsibilities

- Run the Playwright end-to-end tests with two or three signed-in browser clients (`pnpm test:e2e`).
- Sign test users in through the Keycloak page (`src/e2e/auth/signIn.ts`).
- Fetch access tokens for Node clients through the test-only `e2e-cli` client (`src/e2e/auth/tokens.ts`).
- Check sign-in, sign-out, a refused non-member, sharing, removal, the viewer page, and a foreign origin (`src/e2e/tests/access.spec.ts`).
- Check the test realm file and the Keycloak Compose service (`src/e2e/auth/realm.test.ts`).
- Seed a canvas with 2,000 stickies through a Hocuspocus provider (`src/e2e/perf/seed.ts`).
- Drive the shared pan, zoom, and pan scenario with real wheel input (`src/e2e/perf/scenario.ts`).
- Write the GPU report for a MacBook (`pnpm perf:gpu`).
- Gate frame time and sync latency against the stored baseline (`pnpm perf:ci`).
- Gate the p95 sync latency of 20 clients behind a delay proxy below 200 ms (`pnpm perf:ci`, ADR-0018).
- Check editing through a cut link, the link states, a reload with unsynced edits, and the clearing of local copies (`src/e2e/tests/offline.spec.ts`).
- Check agent token issue and revocation in the **Share** panel, an agent edit over REST, and the reload prompt after a refused update (`src/e2e/tests/agents.spec.ts`).

## Not Responsible For

- Shipping code to any runtime image. The package is not in the Compose stack.
- Changing canvas or sync behaviour to make a suite pass.
- Owning canvas data. `sync-server` owns every canvas document and the access tables.
- Running Keycloak. Docker Compose runs it, and each suite expects it at `KEYCLOAK_URL`.

## Data Ownership

The e2e package owns one file, the performance baseline `src/e2e/perf/baseline/ci-baseline.json`. The data contract is at `data-contract.md`.
