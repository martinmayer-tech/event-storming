# Verification Report - 0000164-sign-in-theme

## Started

- The e2e vitest suites, lint, and type checks ran on the tree. CI runs every Playwright spec in three browsers against the test realm.
- The agent ran its own Keycloak 26.4 container with the theme and the test realm, plus a Mailpit container on a network of its own. A Playwright script walked 18 pages in Chromium and ran axe-core on each.
- The new spec ran in Chromium against that container, with the app and the sync server on ports of its own.
- A second container ran the theme in production mode, as the server runs it.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the theme in both realms and on an existing realm | Vitest and Playwright | verified | server.test.ts reads `loginTheme` in both realm files and finds `loginTheme=eventstorming` in the `team-setup.sh` call. sign-in-theme.spec.ts finds the theme's style sheet on the page |
| AC-2: the wrong-password alert | Playwright | verified | sign-in-theme.spec.ts reads the alert text, `aria-invalid` on the password, and `aria-describedby` on both fields, then signs in |
| AC-3: set your password | Container walk | verified | A user with a temporary password, a reset link, and an invitation link each reached **Set your password**. Two passwords that differ showed the error under the second field |
| AC-4: no page names the identity service | Vitest, Playwright, and container walk | verified | server.test.ts reads every theme file and message. The spec reads the page text and title. The walk read the text of 18 pages, with no match |
| AC-5: the token values | Vitest | verified | server.test.ts compares each shared custom property of `login.css` with `tokens.css` |
| AC-6: fonts from the theme | Vitest, Playwright, and production container | verified | server.test.ts checks the 10 relative font URLs, the files, and both licences. The spec and the walk saw both families load. The production container served the font, licence, and icon files |
| AC-7: WCAG 2.2 AA | axe-core and screenshots | verified | axe-core found no violation of any impact on the 18 pages. Screenshots showed the focus ring on a field and a checkbox, and the narrow layout at 390 px |
