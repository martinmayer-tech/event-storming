# Verification Report - 0000155-admin-centre

## Started

- The canvas-web and e2e unit suites, lint, and type checks ran on the tree. The Playwright test `team.spec.ts` needs Keycloak with the current realm, so it runs first in CI on the pull request.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: an Owner sees the team | Vitest with Testing Library, and Playwright in CI | verified locally by unit tests | team-page.test.tsx: each role and state shows. team-link.test.tsx: **Team** shows to Owners and Admins. team.spec.ts covers the menu and the page against Keycloak |
| AC-2: the page changes people | Vitest with Testing Library | verified | team-page.test.tsx: add, edit with only changed fields, remove with an inheritor, restore, and resend. team-api.test.ts: each route and body |
| AC-3: the page follows the caller's role | Vitest, and Playwright in CI | verified locally by unit tests | team-page.test.tsx and team-api.test.ts: an Admin gets actions on Members only and grants Member only |
| AC-4: a Member sees no team page | Vitest, and Playwright in CI | verified locally by unit tests | team-page.test.tsx and team-link.test.tsx: no list, no link, and the plain text |
