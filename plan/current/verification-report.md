# Verification Report - 0000154-editor-invites

## Started

- The sync-server suite ran with PostgreSQL 16. The Keycloak team tests skipped locally, and CI runs them. The canvas-web and e2e unit suites, lint, and type checks ran on the same tree. CI runs the full suite on the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an editor invites a new person | Vitest on both stores and a real server | verified | access.test.ts: a new-only invite creates the invite. api.test.ts: an editor's invite answers 200 and logs `invite-added` with the editor as actor |
| AC-2: an editor changes nobody | Vitest on both stores and a real server | verified | access.test.ts and api.test.ts: a member, a pending invite, or the owner answers 409, and no role or invite changes |
| AC-3: the owner keeps control | Vitest on a real server | verified | api.test.ts: a viewer's invite answers 403 `not-editor`. An editor's withdraw and remove answer 403 `not-owner` |
| AC-4: the panel offers the invite to editors | Vitest with Testing Library | verified | share-panel.test.tsx: an editor sends an invite, sees no **Remove**, **Withdraw**, or **Agents**, and reads the `already-shared` text |
