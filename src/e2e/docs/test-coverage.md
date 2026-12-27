---
title: "Test Coverage: E2E and Performance Suites"
summary: "The tests that the e2e package holds and what each one covers."
status: "active"
version: "0.24.32"
---
# Test Coverage - E2E and Performance Suites

**Component:** e2e

The Vitest tests need no Keycloak. Every Playwright test, both performance suites, and the persist check sign in through Keycloak, so start it first with `docker compose up -d --wait keycloak`.

## Vitest (`pnpm test`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/perf/seed.test.ts` | 2 | Seeds 2,000 stickies with 250 of each kind, and rejects invalid options with a `RangeError` |
| `src/e2e/perf/gate.test.ts` | 3 | Passes at 1.10x, fails at 1.11x, passes at 0.8x, and rejects a bad baseline. The 1 ms sync floor absorbs a small rise. A floor of 0 gates on the ratio alone. |
| `src/e2e/perf/syncLatency.test.ts` | 3 | Returns one finite latency per sample between two Node clients, and rejects a bad sample count or canvas id with a `RangeError` |
| `src/e2e/perf/report.test.ts` | 8 | Median, trimmed mean, p95, mean fps, a software renderer that fails the report, and an escaped table cell. REQ-002 of the paired CI report: the head and base medians with the paired ratio, or the reason no paired run took place. |
| `src/e2e/perf/pairedGate.test.ts` | 11 | The paired frame-time ratio passes at 1.10x and fails above it. A slow runner fails the stored check but passes the paired one. A real regression fails both. The paired check never rescues sync latency. The run order alternates head and base in ABBA blocks. A bad base median throws. 0000022: 5 head and 5 base scenarios with a base build, and 9 head scenarios without one. A failed base tops the head side up to 9 runs (ADR-0033). |
| `src/e2e/repo/coverage-counts.test.ts` | 6 | 0000059 REQ-002: five sample docs fail with a message per broken rule. Every component doc passes. Its file rows sum to their Total, and Unit plus Integration equals the first Total. Every test file has a row (ADR-0075). |
| `src/e2e/repo/browser-projects.test.ts` | 3 | 0000123 REQ-001 AC-1: the Playwright config holds the `chromium`, `firefox`, and `webkit` projects. Only `chromium` sets the fake media flags, and CI installs all three browsers (ADR-0137). |
| `src/e2e/auth/realm.test.ts` | 13 | REQ-001: the `eventstorming` realm, `canvas-web` as a public client with the code flow and PKCE only, the password grant on `e2e-cli` only, three users with verified emails, Keycloak 26.4 from Docker Hub with the realm import, a loopback-only port, the sync server's issuer, key set, and origins in Compose, brute-force protection off, and coturn on loopback ports with the shared secret. 0000153: the team roles, the users who hold them, the team client with its four roles, and its settings in Compose |
| `src/e2e/auth/tokens.test.ts` | 3 | REQ-002: the token source asks `e2e-cli` for a password grant, reuses a token until 30 s before expiry, and reports a refusal with its status |
| `src/e2e/perf/scaleLatency.test.ts` | 9 | REQ-003 of 0000006: the proxy adds 50 ms per hop in each direction, keeps chunk order, and closes cleanly. A sample ends only when all other clients hold the sticky, the round check confirms each sticky through `listStickies`, and a sample times out when one client never sees it. The gate fails at 200 ms in either mode, and the report names the mode, p95, and sample count. 20 clients through the proxy stay below 200 ms in both modes. |
| `src/e2e/deploy/turn-production.test.ts` | 6 | 0000033 REQ-001 and REQ-002: the production coturn override takes its secret, address, realm, and certificate. It serves TLS on 5349 and blocks 24 special-purpose peer ranges. 0000137 REQ-001 AC-3: it sets both relay quotas (ADR-0153). It binds public ports with `!override` and gives none of its five settings a default. 0000147 REQ-001 AC-2 and AC-3: it relays to its own address and allows no other private one (ADR-0164). |
| `src/e2e/deploy/production-compose.test.ts` | 12 | 0000136 REQ-001: the merged production result holds no Keycloak and no development default. Compose stops and names each of the 9 required settings (ADR-0152). Needs the `docker compose` command and no daemon. |
| `src/e2e/deploy/server.test.ts` | 35 | 0000148 REQ-001 AC-1 and AC-2: `setup.sh` writes a private file with four secrets, never replaces it, and refuses five bad inputs. The realm holds no person and no test client. Only the proxy and coturn have public ports, with no development value, and the proxy passes one realm (ADR-0165). 0000149 REQ-001 AC-2: the AWS firewall opens the same ports (ADR-0166). 0000151 REQ-001 AC-3: `prepare.sh` refuses root, a person with no key, and a wide range, before any change (ADR-0168). 0000156 REQ-001 AC-2 to AC-4: `setup.sh` adds the team secret and empty SMTP settings. The realm holds the team roles and client, and Compose gives Keycloak and the sync server the same secret. `team-setup.sh` refuses bad input, adds a missing secret, and passes secrets on its input only (ADR-0172). 0000158 REQ-001 AC-1 to AC-3: the email theme words an invitation and an address check, both realms and Compose use it, and `team-setup.sh` sets it (ADR-0173). 0000164 REQ-001 AC-1 to AC-6: both realms and `team-setup.sh` use the login theme. Its files never name the identity service and load nothing from another host. Its tokens equal the app's, its fonts and licences ship with it, and its forms keep the base field ids (ADR-0180). |
| `src/e2e/deploy/offsite.test.ts` | 13 | 0000150 REQ-001: with stand-ins for the tools, both files of a backup arrive encrypted and once. A bad public key, a bad container, a failed copy, and a wrong checksum stop the copy. The monitor gets no call when the app is silent, or when no complete backup is under 26 hours old (ADR-0167). |
| `src/e2e/deploy/coturn-start.test.ts` | 4 | 0000042 REQ-001 AC-1: the coturn commands in `docker-compose.yml` and the production override start with `-c` and `/dev/null`. Neither holds `-n` (ADR-0057). 0000137 REQ-001 AC-1: both pin coturn 4.19.2 and drop the options that it removed (ADR-0153). |
| `src/e2e/deploy/coturn-cert-reload.test.ts` | 2 | 0000121 REQ-001 AC-1: the production override runs `coturn-cert-reload` as `nobody` in the coturn PID namespace, with the TLS folder read-only and no port. It hashes both files every 60 s and sends `SIGUSR2` on a change (ADR-0136). |
| `src/e2e/repo/api-index-host.test.ts` | 1 | 0000100 REQ-001 AC-1: the API index states the host and default port that `src/sync-server/src/main.ts` binds (ADR-0116). |
| `src/e2e/repo/agent-doc-limits.test.ts` | 3 | 0000101 REQ-001 AC-1: the agent guide and README state the chat limit per token from `src/sync-server/src/chat.ts` (ADR-0117). 0000102 REQ-001 AC-1: the MCP guide states the agent token expiry days (ADR-0118). 0000103 REQ-001 AC-1: the agent guide and the OpenAPI intro state the tutorial progress body cap (ADR-0119). |
| `src/e2e/perf/load.test.ts` | 5 | 0000124 REQ-001 AC-2: load options refuse out-of-range counts, the p95 uses nearest rank, canvas copies compare without order, and the report renders |
| `src/e2e/repo/baseline-command.test.ts` | 1 | 0000128 REQ-001 AC-1: `baselineCommand` in `product.yml` runs `pnpm install --frozen-lockfile`, then `pnpm test` (ADR-0143). |
| `src/e2e/repo/security-policy.test.ts` | 2 | 0000145 REQ-001: `SECURITY.md` links to the private GitHub report form, and the README links to the policy. The policy keeps an open weakness out of public files (ADR-0162). |
| `src/e2e/repo/agent-settings.test.ts` | 2 | 0000146 REQ-001: `.claude/settings.json` turns off every attribution line of Claude Code. Git tracks that file and ignores the rest of the folder (ADR-0163). |
| Total | 147 | |

The seed and latency tests start a sync server that trusts a local key from `createTestKeys`.

## Playwright end-to-end (`pnpm test:e2e`)

Every spec runs on the built page with the headers of the image (ADR-0155).

Each spec signs in through the Keycloak page with `signIn`. The specs before row 5 sign in as `alice` in each browser.

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/tests/two-clients.spec.ts` | 1 | A sticky reaches the other client in both directions |
| `src/e2e/tests/shared-changes.spec.ts` | 5 | A kind, an edit, a move, and a delete reach the other client. A concurrent delete and edit converge. |
| `src/e2e/tests/json-exchange.spec.ts` | 1 | REQ-003 and REQ-004: a client exports a canvas as `{canvasId}.json` and the file holds the stickies. A second canvas imports that file with two clients on it, and both see the stickies. A repeat import adds 0 and skips 2. An invalid file shows an alert. |
| `src/e2e/tests/pan-zoom.spec.ts` | 5 | Wheel pan and zoom, drag pan on empty canvas but not on a sticky, a right drag on a sticky that pans and opens no browser menu (ADR-0177), and the render measure with and without `?perf=1` |
| `src/e2e/tests/offline.spec.ts` | 5 | REQ-001 AC-1 and AC-3 of 0000006: two pages edit through a cut link and converge within 10 s. REQ-001 AC-3: the browser `offline` and `online` events drive the link state. REQ-002 AC-1: an unsynced sticky survives a reload during the cut. REQ-002 AC-2: a viewer's offline load shows the local copy read-only. REQ-002 AC-3: sign-out deletes every local canvas copy. |
| `src/e2e/tests/access.spec.ts` | 6 | REQ-001 AC-1 and AC-2: `alice` signs in, owns a canvas, and signs out to the Keycloak form. A reload then shows the form again. REQ-003 AC-1: `bob` gets the access message. REQ-004 AC-1 and AC-2: `bob` joins as an invited editor, edits live, and gets the access message after removal. REQ-005 AC-2 and AC-3: `carol` joins as a viewer, sees "View only" with export only, follows a change, and exports a file that holds it. REQ-004 AC-1 also checks that the open **Share** panel stays inside the viewport for a short canvas id. REQ-006 AC-2: the API answers a foreign origin with 403 and no CORS header. |
| `src/e2e/tests/agents.spec.ts` | 4 | 0000007 REQ-001 AC-1 and REQ-002 AC-1: the owner issues an agent token in the **Share** panel, and a Node agent adds and moves a sticky over REST that the page shows. REQ-001 AC-3: the owner revokes the token, and the agent's next request gets 401. REQ-001 AC-2: a member who is not the owner sees no **Agents** section. REQ-004 AC-2: a forged update from the page's own provider shows the reload prompt. |
| `src/e2e/tests/agent-mcp.spec.ts` | 1 | 0000008 REQ-004 AC-3: the owner issues an editor token, and an MCP agent over stdio adds and moves a sticky that the browser shows. The agent's `get_changes` sees the person's sticky. |
| `src/e2e/tests/presence-history.spec.ts` | 1 | 0000009 REQ-001 and REQ-002 AC-1 and AC-3: the owner opens a new canvas and sees only their own name, with no "Agent" badge. The History panel reads "No changes yet". An editor agent adds a sticky over REST. Within 2 s the agent shows in "People on this canvas" with its "Agent" badge, after the person. The top history row names the agent with its badge, "added", and the excerpt. It holds an ISO time. A reopened panel reads the same row from the history route. |
| `src/e2e/tests/phases-notes.spec.ts` | 1 | 0000010 REQ-001, REQ-002, and REQ-003: an editor sets the phase, and a second browser sees the palette change. The editor adds two hotspots and a technology note. The pain points panel lists both hotspots, and a choice centres the view. The second browser shows the "T" marker and the "Technology note" line. |
| `src/e2e/tests/a11y.spec.ts` | 1 | 0000011 REQ-005 AC-1: `AxeBuilder` from `@axe-core/playwright` runs the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa` over 8 page states. It fails on any serious or critical violation and names each rule id. `sign-in-theme.spec.ts` scans the sign-in pages. |
| `src/e2e/tests/team.spec.ts` | 3 | 0000155 REQ-001 AC-1: `alice` opens **Team** from the user menu, sees each team role, and axe-core finds no serious or critical violation. She opens the **Add a person** dialog, axe-core checks it too, and Escape gives focus back to the button (ADR-0179). AC-3: `bob` gets **Edit** on `carol` and no action on `alice` or himself. AC-4: `carol` reads that only Owners and Admins manage the team, with no **Team** link (ADR-0171). |
| `src/e2e/tests/keyboard.spec.ts` | 2 | 0000011 REQ-005 and REQ-002 AC-3: an owner performs every canvas action by keyboard only. An invited viewer sees each change and gets no "Move" button. 50 nudges reach the viewer with a p95 below 200 ms. |
| `src/e2e/tests/chat.spec.ts` | 1 | 0000024 REQ-002 and REQ-004: a message from one member reaches a near member and not a far one. An agent message over REST shows near its point. The far member's message lies 1,200 units right of the first (0000051). axe-core finds no serious or critical violation with the panel open. |
| `src/e2e/tests/voice.spec.ts` | 1 | 0000025 REQ-004: Chromium runs with fake media. It pans only once **Reset view** turns on. Two near members join voice and list each other within 10 s. A far member reads "Nobody nearby in voice". axe-core finds no serious or critical violation with the panel open. Mute sets `aria-pressed`, and leave returns the panel to **Join voice**. |
| `src/e2e/tests/tutorial.spec.ts` | 6 | 0000026 REQ-003 AC-3: one member follows the first five steps, each "Step complete" within 1 s. A second browser lists the five domain events. axe-core finds no serious or critical violation with the panel open. A reload resumes at step 6. 0000027 REQ-001 AC-3: a peer's hotspot completes the learner's step within 1 s, then the Process Modelling and command steps complete, with an axe check. 0000028 REQ-003 AC-1: the owner invites bob, and bob opening the canvas completes the presence step within 1 s. Opening History completes the next step, with an axe check. 0000029 REQ-002 AC-1: with fake media, a chat message completes its step within 1 s. 0000030 REQ-002 AC-1 and AC-3: **Join voice** alone leaves the voice step open, and a second person in voice nearby completes it within 10 s, with an axe check. 0000031 REQ-001 AC-3: after opening **History** and a reload, the history step shows "Step complete" within 1 s. 0000032 REQ-001 AC-3: a second browser context for the same person opens at the history step with "Step complete". |
| `src/e2e/tests/security-headers.spec.ts` | 2 | 0000139 REQ-001: the page sends four security headers. Sign-in and an edit block nothing. The policy blocks an inline script, a string timer, and a foreign server (ADR-0155). |
| `src/e2e/tests/sign-in-theme.spec.ts` | 3 | 0000164 REQ-001: the sign-in page loads the EventStorming style sheet and fonts, shows the pitch, the labelled fields, and the no-account note, and never names the identity service. A wrong password shows one alert that both fields point to, and the right one still signs in. **Show password** reveals the text and **Hide password** hides it. axe-core finds no WCAG violation on either page (ADR-0180). |
| `src/e2e/tests/home.spec.ts` | 2 | 0000165 REQ-002 to REQ-004: `alice` signs in at `/` and sees **Your canvases**. **New canvas** opens a board at `Untitled canvas`, and she renames it in place. The home page lists the card with **Owner**, the phase, and the change time. The filter hides it under **Shared with you**, and the card opens the board again. `carol`, invited as a viewer, finds the canvas marked **Invited** and sees no rename pencil. axe-core finds no serious or critical violation on the home page or the rename form (ADR-0181). |
| `src/e2e/tests/account.spec.ts` | 4 | 0000166 REQ-001 to REQ-004: `carol` opens **Your account** from the user menu and sees her name, email, username, and **Member**, with no role control. She renames herself and back, and a new email shows the waiting notice while the field keeps the old address, after a reload too. `bob` chooses **Change password**, reaches **Set your password** on the sign-in service, and **Cancel** brings him back to the page with "You kept your current password." A signed-out unknown confirm link says it expired or was used. axe-core finds no serious or critical violation on the page, with the notice, or on the confirm page (ADR-0182). |
| `src/e2e/tests/board-chrome.spec.ts` | 1 | 0000167 REQ-001 and REQ-002: the board fills the window. The empty board points at the domain event and opens the tutorial. A rail press, a dropped Actor swatch, and a double-click each add a sticky where expected and open its text on the board. Fit zooms out to a far sticky, and the level resets to 100%. Three panels stack in the side column, and Escape closes the newest. The user menu holds **Your account**, **Export JSON**, **Import JSON**, and **Sign out**. The share dialog invites a viewer, names the team rule, and offers **Cancel invite**. The viewer gets the legend, no rail, and no sticky from a double-click. axe-core finds no serious or critical violation in each state (ADR-0183). |
| `src/e2e/tests/edit-in-place.spec.ts` | 1 | 0000168 REQ-001 to REQ-003: a rail press opens the new sticky's text on the board with the key hint. Tab adds the next sticky to the right and Enter the next one below, a grid step apart. Escape writes the text and keeps the edit menu. The sticky casts a shadow. The menu changes the kind, duplicates, and deletes. A double-click opens a sticky's text, and a press on empty board writes it. A viewer can't select or edit. axe-core finds no serious or critical violation (ADR-0184). |
| `src/e2e/tests/icon-buttons.spec.ts` | 2 | 0000169 REQ-001 and REQ-002: the pencil beside the canvas name is an icon button of 32 px or more, and hover or keyboard focus shows its name as a tooltip that Escape hides. A press on the name opens a field with no buttons. Enter keeps a new name, Escape leaves it, and a press elsewhere keeps it. **Fit**, the **Stickies** panel's Move, Edit, and Delete, **Close panel**, and the share dialog's **Cancel invite** and **Close** are icon buttons, and **Invite** keeps its word. A viewer sees the name as plain text with no pencil. On the home page, a press on a card's name renames the canvas in place without opening it, the name holds after a reload, and a press on the card's details opens it. axe-core finds no serious or critical violation in each state (ADR-0185). |
| Total | 59 | |

## Restart check (CI Compose job)

`src/e2e/scripts/persist-check.ts` has no test file. The CI Compose job runs `write`, restarts the sync server, then runs `read`, as `alice` both times. The job covers REQ-001 of 0000004 across a restart of the real stack.

## Production rehearsal (`pnpm rehearse`, not run by `pnpm test:e2e`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/rehearsal/public.rehearsal.ts` | 1 | 0000147 and 0000148 REQ-001: the files of `deploy/server` run on one machine. Two people sign in with one-time passwords, and an edit of one reaches the other. The admin pages answer 404. Both may use the relay only, and each receives audio over TURN with TLS. coturn refuses another private address. The server encrypts a backup and copies it to an emulator of Azure Storage. A restore from that copy brings back both databases, and a script removes a person (ADR-0164, ADR-0165, ADR-0167). 0000156 REQ-001 AC-3 and AC-4: `team-setup.sh` makes `alice` an Owner, and her team page adds a person through the add dialog, whose set-up email reaches Mailpit (ADR-0172, ADR-0179). |

`src/e2e/rehearsal/stack.ts` runs the scripts of `deploy/server` with a folder and a project name of its own, and removes both at the end. The CI job **Production rehearsal** runs the command on each pull request.

## Performance suites (not run by `pnpm test:e2e`)

| File | Tests | Covers |
|------|-------|--------|
| `src/e2e/perf/gpu.perf.ts` | 1 | `pnpm perf:gpu`: three phases and the report verdict |
| `src/e2e/perf/ci.perf.ts` | 2 | `pnpm perf:ci`: with a base build, it runs 5 head and 5 base scenarios in ABBA order. Without one, it runs 9 head scenarios. It then runs 9 sync rounds, checks the gate, and writes the report (ADR-0033). REQ-003 AC-3 of 0000006: the 20-client p95 stays below 200 ms with 50 ms per hop. |
| `src/e2e/perf/load.perf.ts` | 1 | `pnpm perf:load`: 50 people and 10 agents edit one canvas, then every copy must agree with 0 mismatches |

The performance suites check frame time against a threshold, so they have no separate unit tests for the frame figures. The report helpers have Vitest coverage.

The performance suites sign in as `alice` before the timed steps. Their Node clients fetch tokens through `createTokenSource("alice")`.

## Gaps

- No end-to-end test waits for a real silent renewal. The test realm issues 300 s tokens, and the `canvas-web` unit suite covers the renewal (REQ-001 AC-3).
- The sign-out test checks the Keycloak form only. It does not reload the canvas URL afterwards.
- The viewer test checks that "Export JSON" shows. It does not download the file.
- The removal test waits up to 5 s for the access message. The 1 s limit holds only in the `sync-server` integration test.
- No end-to-end test drags a sticky as a viewer.
- The latency tests do not cover the browser render path.
- No browser test reloads offline after the stored token expires. Such a page goes to the identity provider.
