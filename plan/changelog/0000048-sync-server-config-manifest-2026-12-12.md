# Changelog (0000048-sync-server-config-manifest, 12 DEC 2026)

**Feature:** Sync server configuration in its manifest
**Version:** 0.24.5 (sync-server 0.18.3)
**PR:** [#50](https://github.com/martinmayer-tech/event-storming/pull/50). The north-star skill sets the link in its post-merge commit.

## What changed

- The sync-server manifest gains an `Environment` input that names all 9 settings, with defaults and rules.
- A guard test checks the manifest and the interface contract table against every setting that `src/` reads.
- The contract table names `src/iceServers.ts` as the reader of the TURN settings.
- ADR-0064 records the decision.

## Why

Operators had to read the code or the contract to find each setting. Nothing kept either list in step with the code.

## Deviations

- The docs pass also corrected the unit case list in the coverage doc and the contract version.

## Validation results

- The clean clone passed 1064 tests and skipped 1. Playwright passed 40.
- A scratch read of an extra setting failed all 3 guard tests by name.

## Skipped phases

None.
