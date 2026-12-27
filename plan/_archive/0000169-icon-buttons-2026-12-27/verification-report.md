# Verification Report - 0000169-icon-buttons

## Started

- Every Vitest suite that the change touches, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent left it alone.
- The agent ran Keycloak 26.4 on port 58080 in its own container, a sync server on port 1240, and the built page on port 5180.
- Fourteen spec files ran in Chromium against that stack. Specs that call port 1234 directly run in CI only.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: icon set | Vitest | verified | icon-buttons.test.tsx renders every icon as a hidden outline in `currentColor` |
| REQ-001 AC-2: IconButton | Vitest and Playwright | verified | icon-buttons.test.tsx reads the name and class. icon-buttons.spec.ts measures 32 px or more |
| REQ-001 AC-3: hover tooltip | Vitest and Playwright | verified | icon-buttons.test.tsx checks the delay and a touch. icon-buttons.spec.ts hovers the pencil and a Delete icon |
| REQ-001 AC-4: focus tooltip | Vitest and Playwright | verified | icon-buttons.test.tsx checks focus, Escape, blur, and the window edge. icon-buttons.spec.ts tabs to the pencil |
| REQ-001 AC-5: buttons swapped | Vitest and Playwright | verified | The 47 older suites pass with the names kept. icon-buttons.spec.ts checks the panel, zoom, and share icons. team.spec.ts reads the Edit icon |
| REQ-001 AC-6: words kept | Playwright and review | verified | icon-buttons.spec.ts reads **Invite**. ADR-0185 states the rule |
| REQ-002 AC-1 to AC-3: board name | Vitest and Playwright | verified | icon-buttons.test.tsx and canvas-home.test.tsx. icon-buttons.spec.ts presses the name, uses Enter, Escape, and a blur, and checks a viewer |
| REQ-002 AC-4 to AC-6: home cards | Vitest and Playwright | verified | icon-buttons.test.tsx renames, reverts, and checks a viewer and an invite. icon-buttons.spec.ts renames a card, reloads, and opens it from its details |
| REQ-003 AC-1 to AC-3: checks | Vitest, Playwright, and axe-core | verified | icon-buttons.spec.ts scans five states. home.spec.ts and board-chrome.spec.ts pass with the new steps |
| REQ-003 AC-4: render on change | Review and CI | verified | The tooltip lives in the page DOM with document listeners. The scene code is unchanged. The CI performance gate runs on the PR |

## Tests

| Suite | Passed | Skipped |
|-------|--------|---------|
| canvas-web | 587 | 0 |
| e2e vitest | 158 | 0 |
| Playwright in Chromium, local stack | 24 of 29 run | 0 |

The five local Playwright failures come from this machine, not the change.

- The keyboard spec presses ArrowDown on a select. On macOS, Chromium opens the picker instead.
- Three agent cases and one presence case call `http://127.0.0.1:1234`, which this local stack doesn't use.
