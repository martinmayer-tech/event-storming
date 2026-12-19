# Changelog (0000133-rest-access-recheck, 19 Dec 2026)

**Feature:** REST access recheck
**Version:** 0.24.85
**PR:** [#136](https://github.com/martinmayer-tech/event-storming/pull/136). The north-star skill sets the link in its post-merge commit.

## What changed

- Each REST write checks the token, canvas, and role again after its body arrives (ADR-0149).
- `src/sync-server/test/access-recheck.test.ts` covers a removed member, a lowered role, and a revoked token.
- `plan/north-star.md` holds the tenth goal, and the roadmap holds its nine rows (ADR-0148).

## Why

The security scan of 2026-12-19 found that a write still landed if the owner removed the caller while its body arrived.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,262 passed, 0 failed, 0 inherited.
- after a token revocation, the branch refused the late write with 401 and stored nothing. `main` stored it with 201.

## Skipped phases

None
