---
title: "Discovery - 0000016-offline-viewer-flake"
summary: "Raw findings for the End-to-end tests failure on main after PR #8."
---
# Discovery - 0000016-offline-viewer-flake

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/0000007-agent-api-2026-12-10/` exists |
| Git pre-flight | `ccr-faa7b161-q4ts8j`, reset to `origin/main` after PR #8 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.7.0`
- Constraining ADRs: 0016 and 0017.
- CI on main `b395882` fails End-to-end tests. The other checks pass. The PR run on `929c572` passed the same job.
- The failing test is `src/e2e/tests/offline.spec.ts:266`, "a viewer's offline load shows the local copy read-only".
- The first attempt found no sticky after the offline reload. The retry found the sticky but no **View only** badge.
- The test polls until the `es-canvas:` database exists, then cuts the link and reloads.
- `session.ts:295` creates the database first. `session.ts:307` and `:385` store the role later, and y-indexeddb writes the document state on its own schedule.
- Cause: the test cuts the link before the copy holds the sticky or the role. The app behaves as ADR-0016 states.
- Earlier main runs passed this test, so the race shows only on a slow runner.

## Light self-check

- Expected behaviour: the test cuts the link only once the local copy holds the role and at least one document update.
- Acceptance check: End-to-end tests pass on the PR and on main, and the spec passes 20 repeats locally.
- Version bump: none. The change touches the browser tests only.
