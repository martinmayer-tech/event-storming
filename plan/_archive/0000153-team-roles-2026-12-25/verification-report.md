# Verification Report - 0000153-team-roles

## Started

- The sync-server suite ran with PostgreSQL 16 and with Keycloak 26.4 holding the test realm. The e2e unit suite, lint, and type checks ran on the same tree. CI runs the full suite on the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an Owner controls the team | Vitest and real Keycloak | verified | team.test.ts: add, change, and restore. team-keycloak.test.ts: Keycloak holds each new person, name, and role |
| AC-2: an Admin manages Members only | Vitest and real Keycloak | verified | team.test.ts: six refusals with 403 and no change. team-keycloak.test.ts: an Admin's role change answers 403 |
| AC-3: removal hands the boards over | Vitest on both stores | verified | team.test.ts and team-handover.test.ts: the heir owns the boards, the person leaves the rest, and their account, sessions, agent tokens, and access token stop working |
| AC-4: the team keeps an Owner | Vitest | verified | team.test.ts: demoting or removing the last enabled Owner answers 409 `last-owner` |
