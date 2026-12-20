# Changelog (0000147-production-rehearsal, 20 Dec 2026)

**Feature:** Production rehearsal
**Version:** 0.24.99
**PR:** [#154](https://github.com/martinmayer-tech/event-storming/pull/154). The north-star skill sets the link in its post-merge commit.

## What changed

- Two people who both need the voice relay now hear each other on a production deployment (ADR-0164).
- `pnpm rehearse` runs the production stack on one machine and tests it with two browsers.
- CI runs the rehearsal on each pull request.
- The README states what the reverse proxy must allow.

## Why

No test ran the production settings as a whole. The first rehearsal found that coturn refused calls between two people who both need the relay.

## Deviations

The human chose a rehearsal on the Mac. It never completed there, because Docker has too little memory. CI ran it instead.

## Validation results

- Clean-clone full suite: 1,344 passed, 0 new failures, 0 inherited.
- The production Compose files ran on a Linux host in CI, behind a TLS proxy, with two browsers in a voice call. No test ran on a public network.

## Skipped phases

None
