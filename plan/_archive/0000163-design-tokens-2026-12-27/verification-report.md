# Verification Report - 0000163-design-tokens

## Started

- The canvas-web suite, the e2e vitest suites, lint, and type checks ran on the tree. A Vite build bundled the font files. CI runs the full suite and the Playwright specs on the pull request.
- A local Vite page rendered the team page and its dialogs with a stand-in API, to compare them with the Team artboard.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: the shared token names and light values | Vitest | verified | design-tokens.test.ts compares every declaration of tokens.css with the handoff table, and checks the single import |
| REQ-001 AC-2: the fonts come from the app, with their licence | Vitest and build | verified | design-tokens.test.ts checks the five imports, the relative `woff2` URLs, `font-src 'self'`, the licence files, and a build setting that inlines no font. The Vite build emitted 32 `woff2` files, no data URL font, and no foreign URL |
| REQ-001 AC-3: the base controls | Vitest | verified | design-tokens.test.ts finds each base class, the focus ring, the dialog radius and elevation, and the scrim |
| REQ-002 AC-1 to AC-3: header, table, and reasons | Vitest | verified | team-page.test.tsx checks the banner, the badges, the marks, "(you)", the boards, and the reason text |
| REQ-002 AC-4: modal dialogs | Vitest and Playwright | verified | team-page.test.tsx checks `inert`, the first focus, the Tab loop, and the focus return. team.spec.ts opens the add dialog, runs axe-core, and checks the focus return after Escape |
| REQ-002 AC-5: the add dialog | Vitest | verified | team-page.test.tsx checks a refusal in the dialog with the typed values kept, and the Admin role help |
| REQ-002 AC-6: block page and user menu | Vitest | verified | block-email-change-page.test.tsx checks the header. auth.test.tsx and team-link.test.tsx pass unchanged on the user menu |
| REQ-002 AC-7: the team rules | Vitest | verified | Every team-page rule test passes. Only the names in ADR-0179 changed |
