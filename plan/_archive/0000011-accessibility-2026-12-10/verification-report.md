---
title: "Verification report - 0000011-accessibility"
summary: "P3 execution verification of the Canvas view keys, keyboard move, panel focus, kind shapes, and the axe and keyboard checks. The agent ran the real sync server, canvas-web, Keycloak, and a browser. 15 criteria pass. One clause is not-verifiable."
---
# Verification report - 0000011-accessibility

Date: 10 Dec 2026, 19:56 to 20:06 UTC. Branch head at the end: `e5b6009`. Commits after `d2cce33` touch docs only, so the code under test did not change during the run.

## What ran and how

| Process | How it started | Settings |
|---------|----------------|----------|
| Keycloak 26 | Already running in Docker on port 8080 | Test users alice and carol |
| sync-server | `pnpm --filter @event-storming/sync-server start` | `SYNC_STORAGE=memory`, `PORT=1234`, `OIDC_ISSUER`, `OIDC_JWKS_URL`, `ALLOWED_ORIGINS=http://127.0.0.1:5173`, as in `playwright.config.ts` |
| canvas-web | `vite --port 5173 --strictPort --host 127.0.0.1` | `VITE_SYNC_URL=ws://127.0.0.1:1234`, `VITE_OIDC_AUTHORITY` on Keycloak |
| Browser | `require('playwright')`, `chromium.launch()` with no options | Viewport 1280 by 720, `deviceScaleFactor` 1. Real Keycloak sign-in through the login form. |
| axe-core | `@axe-core/playwright` from `src/e2e/node_modules` | Tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` |
| CI perf suite | `CI=true pnpm perf:ci` in `src/e2e` | Its own servers on ports 1240 and 5180 |
| Fault clone | `git clone` into the scratch folder, `pnpm install --frozen-lockfile --offline` | The keyboard spec ran there with its own servers |

After sign-in, every keyboard criterion used `page.keyboard` alone. The script read the view offset and each sticky position from the Pixi layer, through the Pixi `__PIXI_APP_INIT__` hook. Shape setup used the edit form X and Y fields, because REQ-004 asks for no keyboard path.

Scripts and raw output sit in `/tmp/claude-0/s/254905690561/scratchpad/verify11/`. Files `ui.json`, `v2.json`, `perf.log`, `base.log`, and `fault-a.log` to `fault-c.log` hold the evidence. Screenshots `shapes-100.png`, `shapes-25.png`, `shapes-25-x4.png`, and `r1-focus-outline.png` show the scene. The agent stopped both servers by process group, then deleted the fault clone.

## Results

| Criterion | Outcome | Key evidence |
|-----------|---------|--------------|
| REQ-001 AC-1 arrow keys pan the focused view | verified | View (0, 0), then (-50, 0) after ArrowRight, then (-50, -200) after Shift+ArrowDown. Window scroll stayed at 70 on a page 818 px tall. |
| REQ-001 AC-2 zoom keys match the buttons | verified | "+", "=", "-", "0" gave readouts "125%", "156%", "125%", "100%". The view returned to (0, 0) at scale 1. |
| REQ-001 AC-3 keys act only on the focused region | verified | On "Add sticky", ArrowRight and "+" left the view at (0, 0) and "100%". Tab reached region "Canvas view" after 6 presses. Outline solid 3 px. |
| REQ-002 AC-1 arrow keys nudge a sticky | verified | Command at (40, 40). Enter set `aria-pressed` true. Positions (50, 40), then (50, 90). Live region: "Command Place order at x 50, y 90", no "Kafka". |
| REQ-002 AC-2 Enter or Escape ends move mode | verified | Escape, then ArrowLeft: `aria-pressed` false, focus on Move, sticky at (50, 90). Enter gave the same result. A Tab blur also ended it. |
| REQ-002 AC-3 nudges reach a viewer, viewers cannot move | verified | 50 nudges, 50 arrivals in the viewer scene. p95 33.5 ms, median 16.6 ms, max 34.1 ms. The viewer had 0 Move buttons. |
| REQ-003 AC-1 opening a panel focuses its heading | verified | Enter on Share, History, and Pain points focused `h2` "Sharing", "History", and "Pain points" in turn |
| REQ-003 AC-2 Escape closes a panel | verified | Escape on hotspot button "Slow payment" closed Pain points. Focus went to its toggle, `aria-expanded` false. Share and History gave the same. |
| REQ-003 AC-3 Escape cancels the edit form | verified | Text changed to "Order sent", then Escape. The form left, the label read "Domain event: Order placed", focus on its Edit button. |
| REQ-004 AC-1 every kind has its own outline and size | verified | 8 triples, 8 distinct. Domain event `rectangle`, command `arrow`, read model `cut-top`, policy `rounded`, external system `hexagon`. |
| REQ-004 AC-2 the legend draws each outline | verified | 8 items, each with 1 `aria-hidden` swatch whose points match `outlinePoints` at one tenth. Each name sits in a text node. |
| REQ-004 AC-3 outlines keep the frame time | verified | `frameTimeMs` 0.3259 against baseline 0.8979, ratio 0.363. Result PASS. |
| REQ-005 AC-1 axe finds no serious or critical issue | verified | 8 page states. Each gave 0 critical, 0 serious, 0 moderate, and 0 minor violations. |
| REQ-005 AC-2 every canvas action works by keyboard | verified | The agent drove the actions by keyboard. The spec passed in a clone and failed under 3 faults. A search found 0 pointer or fill calls. |
| REQ-005 AC-3 both specs are listed | verified | `playwright test --list` held `a11y.spec.ts` and `keyboard.spec.ts`. CI job `e2e` runs `pnpm test:e2e`. |
| REQ-005 AC-3 both specs pass in CI | not-verifiable | No CI run exists for this feature yet. P4 opens the PR. The keyboard spec passed locally in 9.1 s. |

## Fault check

The keyboard spec never ran RED in P2. So the agent broke one keyboard path at a time in a scratch clone and ran `pnpm exec playwright test tests/keyboard.spec.ts --trace off`.

| Fault | Spec result | Failure |
|-------|-------------|---------|
| None (baseline) | 2 passed in 9.1 s | None |
| (a) Canvas view ignores ArrowRight | 1 failed, 1 passed | Line 267, `expect.poll(...).not.toBe(start)`: "Timeout 5000ms exceeded while waiting on the predicate" in the pan step |
| (b) Escape does not close the Share panel | 1 failed, 1 passed | Line 182, `toBeFocused()` on the Share toggle: "Expected: focused, Received: inactive" |
| (c) No Move button | 1 failed, 1 passed | Line 234, `toBeFocused()` on "Move Command: Place order now": "element(s) not found" |

Each fault turned the spec red at the step for that path. The passing test in each run is the source search, which reads no app code.

## Detail per criterion

### REQ-001 AC-1: arrow keys pan the focused view

- Method: Tab from "Add sticky" to the region, then ArrowRight and Shift+ArrowDown.
- The Pixi layer read (0, 0, scale 1), then (-50, 0), then (-50, -200).
- `window.scrollY` read 70 before and after the keys. The page was 818 px tall in a 720 px window, so it could scroll.
- ArrowLeft and Shift+ArrowUp brought the view back to (0, 0).

### REQ-001 AC-2: zoom keys match the zoom buttons

- Method: "+", "=", "-", and "0" on the focused region.
- The "Zoom level" readout gave "125%", "156%", "125%", and "100%" in turn.

### REQ-001 AC-3: the keys act only on the focused region

- With focus on "Add sticky", ArrowRight and "+" left the view at (0, 0) and the readout at "100%".
- Tab reached the region after 6 presses. Its ARIA snapshot reads `region "Canvas view"`, with `tabIndex` 0.
- The region matched `:focus-visible` with outline `solid 3px rgb(26, 95, 180)`. Screenshot `r1-focus-outline.png` shows it.
- The canvas sits inside an element with `aria-hidden="true"`.

### REQ-002 AC-1: arrow keys nudge a sticky in move mode

- Method: script `v2.cjs`. A fresh canvas got Command "Place order" first, at (40, 40), with note "Runs on Kafka" set by keyboard.
- Tab reached "Move Command: Place order". `aria-pressed` read `false`, then `true` after Enter.
- ArrowRight moved the drawn sticky to (50, 40). Shift+ArrowDown moved it to (50, 90).
- The live region read "Command Place order at x 50, y 90". It carries `aria-live="polite"` and no role. It held no "Kafka".
- Window scroll stayed at 965 during the nudges.
- In `ui.cjs` the same command started at (280, 40) and moved to (290, 40), then (290, 90). The viewer scene showed (290, 90).

### REQ-002 AC-2: Enter or Escape ends move mode

- Escape set `aria-pressed` to `false` and kept focus on "Move Command: Place order". A later ArrowLeft left the sticky at (50, 90).
- Enter started move mode again, a second Enter ended it, and ArrowLeft left the sticky at (50, 90).
- Tab away from the button in move mode set `aria-pressed` to `false`.
- Move mode on "Read model: Order list" ended it on the command. One button read `aria-pressed="true"`.

### REQ-002 AC-3: a nudge reaches other browsers, and viewers cannot move

- Method: alice invited carol as a viewer through the Share panel by keyboard. Carol opened the canvas in a second context.
- A capture listener in alice's page stamped each arrow keydown. A 1 ms poll in carol's page stamped each new position of the drawn sticky.
- 50 nudges gave 50 matched arrivals. p95 33.5 ms, median 16.6 ms, max 34.1 ms.
- Carol's page held 0 Move buttons and 0 Edit buttons, with all 8 stickies listed.

### REQ-003 AC-1: opening a panel moves focus to its heading

- Enter on "Share" focused `h2` "Sharing". Enter on "History" focused `h2` "History". Enter on "Pain points" focused `h2` "Pain points".

### REQ-003 AC-2: Escape closes a panel and returns focus

- Pain points: Tab from the heading reached the "Slow payment" button. Escape removed the "Pain points" list. Focus went to the toggle, with `aria-expanded="false"`.
- Share: Escape in the Email field closed the panel. Focus went to "Share", with `aria-expanded="false"`.
- History: Escape on the heading closed the panel. Focus went to "History", with `aria-expanded="false"`.
- Escape on the Canvas view left an open History panel open, with `aria-expanded="true"`.
- Observation: an empty History panel holds no focusable element besides its heading. Tab from the heading leaves the panel.

### REQ-003 AC-3: Escape cancels the edit form

- Enter on "Edit Domain event: Order placed" opened the form. Control+A and typing gave "Order sent".
- Escape removed the form. The list still read "Domain event: Order placed".
- Focus landed on "Edit Domain event: Order placed".

### REQ-004 AC-1: every kind has its own outline and size

- Method: the page imported `/src/stickyStyles.ts` from the running Vite server.
- Triples: domain event `rectangle` 160x100, command `arrow` 160x100, actor `rectangle` 100x80, policy `rounded` 220x100.
- Read model `cut-top` 160x100, external system `hexagon` 220x100, aggregate `rectangle` 220x160, hotspot `rectangle` 120x120 at 45 degrees.
- The 8 outline and size pairs held 8 distinct values.
- Screenshot at 100% (`shapes-100.png`): the scene draws each outline as below.
  - Command: blue, with a point on its right edge.
  - Domain event: orange rectangle. Actor: small yellow rectangle. Aggregate: tall pale yellow rectangle.
  - Policy: wide lilac rectangle with rounded corners.
  - Read model: green rectangle with both top corners cut.
  - External system: wide pink shape with both side edges pointed.
  - Hotspot: pink diamond.
- Screenshot at 25% (`shapes-25.png`, upscaled in `shapes-25-x4.png`): the readout read "25%" and the labels hid. Each of the 8 outlines kept its shape.

### REQ-004 AC-2: the legend draws each outline

- 8 legend items in Software Design. Each holds 1 `svg` swatch.
- Each `svg` carries `aria-hidden="true"` inside a `span` with `aria-hidden="true"`.
- Each `polygon` matched `outlinePoints` for its kind at one tenth. Vertex counts: 4, 5, 4, 20, 6, 6, 4, and 4.
- Each item names its kind in a text node. The ARIA snapshot lists the 8 names only.

### REQ-004 AC-3: outlines keep the frame time

- Method: `CI=true pnpm perf:ci` from `src/e2e`. The suite seeds 2,000 stickies across all 8 kinds and pans at 25%.
- Per-run frame times: 0.3663, 0.3365, 0.3280, 0.3008, 0.3009, 0.2960, 0.3259, 0.3287, and 0.3156 ms.
- Row: `| frameTimeMs | 0.3259 | 0.8979 | 0.363 | 0.0 | pass |`. The gate allows a ratio of 1.10.
- `syncLatencyMs` read 0.9785 against 1.0250, ratio 0.955. Result PASS, 2 passed in 3.5 min.

### REQ-005 AC-1: axe-core finds no serious or critical issue

| Page state | Critical | Serious | Moderate | Minor |
|------------|----------|---------|----------|-------|
| Empty canvas | 0 | 0 | 0 | 0 |
| All 8 kinds at Software Design | 0 | 0 | 0 | 0 |
| Edit form open | 0 | 0 | 0 | 0 |
| Share open | 0 | 0 | 0 | 0 |
| History open | 0 | 0 | 0 | 0 |
| Pain points open | 0 | 0 | 0 | 0 |
| Move mode | 0 | 0 | 0 | 0 |
| Viewer canvas | 0 | 0 | 0 | 0 |

No scan ran on the Keycloak page.

### REQ-005 AC-2: every canvas action works by keyboard

- The agent drove these by keyboard in `ui.cjs`: share invite and role, set phase, choose kind, and add 8 stickies.
- It also drove edit text and note, move, pan, zoom in and out, and reset, and the three panels.
- Pain points go-to moved the view from (0, 0) to (18.1, -72.9).
- Export JSON saved 8 stickies, phase `software-design`, and the command note. Tab then focused "Import JSON".
- Delete of "Hotspot: Slow payment" left 7 stickies in the viewer. Sign out showed the Keycloak form.
- The keyboard spec passed in the clone, and each of the 3 faults turned it red.
- A search of `keyboard.spec.ts` for `click(`, `fill(`, `page.mouse`, `.check(`, and `selectOption(` found 0 matches.

### REQ-005 AC-3: both specs gate CI

- `pnpm exec playwright test --list` held `a11y.spec.ts` with 1 test and `keyboard.spec.ts` with 2, out of 32 in 12 files.
- `.github/workflows/ci.yml` job `e2e` runs `pnpm test:e2e`, which picks up `testDir: "tests"`.
- A pass in CI stays not-verifiable until P4 opens the PR.
