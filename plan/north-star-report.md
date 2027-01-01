---
title: "North Star Report"
summary: "What the agent built towards the north star, and what remains open."
---
# North Star Report

**Achieved:** 2027-01-01T15:09:14Z
**North star:** `plan/north-star.md`

## Summary

The product is a real-time EventStorming canvas for people and agents. Main runs version 0.64.0, and the live server runs 0.63.0. The twenty-first goal made the live server safe to run. `deploy/server/update.sh` updates the app and rolls back to the old version when a check fails. `deploy/server/rebuild.sh` rebuilds a lost server from its settings file and newest backup. The target is 60 minutes in all, and 20 for the script. In CI the script took 103 seconds from cold images. Backups now run every hour, so a fault loses at most an hour of board changes. The human still runs the usability sessions with real facilitators.

## Twenty-first goal

The goal is complete. The roadmap holds no planned or active row, and the backlog is empty.

### Features

| Feature id | Title | PR | ADR | Version |
|-----------|-------|----|-----|---------|
| 0000226-sre-safe-ops | Safe updates, fast rebuilds, and hourly backups | [#277](https://github.com/martinmayer-tech/event-storming/pull/277) | [ADR-0226](../docs/adr/0226-update-with-rollback.md), [ADR-0227](../docs/adr/0227-rebuild-time-target.md), [ADR-0228](../docs/adr/0228-hourly-backups.md), [ADR-0229](../docs/adr/0229-ci-lanes-move-nothing.md) | 0.61.1, e2e 0.56.0 |

### Choices the agent made

- Time target: 60 minutes from the decision to rebuild until people edit again. The budget gives 30 minutes to the human steps, 10 to fetch the backup, and 20 to `rebuild.sh` (ADR-0227).
- Backups: every 60 minutes, with a drill on each backup. Every backup stays for 48 hours, then the first of each UTC day for 14 days. Each goes to Azure, which keeps 30 days (ADR-0228).
- The north-star limit now reads 1 hour of board changes, and 75 minutes after a disk loss.
- A rollback restores the pre-update backup only when the new version changed the schema (ADR-0226).

### What the human does on the live server

1. Update the live server from 0.58.0 as "Update by hand" in `deploy/server/README.md` says, because 0.58.0 has no `update.sh`. Use `deploy/server/update.sh` for every update after that.
2. Run `deploy/server/compose.sh up -d backup offsite`, so the hourly backups and the new heartbeat limit start. The update in step 1 does this too.
3. Leave the DNS records as they are. The live `A` record already has a time to live of 300 seconds, and a rebuild changes only that record.
4. Keep `azure.pem` in the password manager beside the settings file, because a rebuild needs both.
5. Try `deploy/server/rebuild.sh` once on a spare server.

## Fix after the twenty-first goal

The human said that only the domain has an `A` record, and the other five names are `CNAME` records. Feature 0000227-dns-cname-guide changed the server guide to match (ADR-0230). It changed no code and no version. `deploy/aws` and `deploy/ovh` still make six `A` records.

## Addition to the twenty-first goal

On 2027-01-01 the human reported that two invites showed "Invited" and sent no email. The human asked that an invite invite people who aren't members. Feature 0000228-board-invite-email shipped in PR [#281](https://github.com/martinmayer-tech/event-storming/pull/281) as version 0.62.0.

| Feature id | Title | PR | ADR | Version |
|-----------|-------|----|-----|---------|
| 0000228-board-invite-email | A board invite sends an email | [#281](https://github.com/martinmayer-tech/event-storming/pull/281) | [ADR-0231](../docs/adr/0231-board-guests.md), [ADR-0232](../docs/adr/0232-invite-delivery.md) | 0.62.0 |

### The human's rules

- 2027-01-01 00:58 UTC: a team Owner or Admin chooses whether a new person is a board guest or a team member. A Member's invite always adds a guest.
- 2027-01-01 01:00 UTC: an Owner or Admin can make a guest a team member later.

### What the Share panel says

| Case | Panel text |
|------|-----------|
| New account | "Invitation sent to {email}. They choose a password from the email, then the board opens. They join as a board guest." The last words read "a team member" when an Owner or Admin chose that. |
| Existing account | "Email sent to {email} with a link to the board." |
| Mail off | "The invite is saved, but this server sends no email. Send {email} the board link yourself." |
| Mail failed | "The invite is saved, but the email to {email} did not go out. Use Resend later." |
| A guest invites a new address | "The invite is saved, but {email} has no account yet, and only team members can create accounts. Ask the board owner, or a team Owner or Admin, to invite them." |
| Account service down | "The invite is saved, but the server could not reach the account service, so no email went out. Use Resend later." |

### What the human does on the live server

1. Update the live server to 0.62.0 as "Update the app" in `deploy/server/README.md` says.
2. Run `deploy/server/team-setup.sh` with your user name once more. It adds the `board-guest` role. Until then, an invite to a new address reads that the server could not create an account.
3. Check that `deploy/server/.env` holds the SMTP settings, because the sync server sends the board-link email itself.
4. Invite the two test addresses again from **Share**. Each gets the set-password email, which ends on the board.

## Second addition to the twenty-first goal

On 2027-01-01 the human reported that the set-password page from an invite showed an empty Email field. The human also asked that people pick a unique username. Feature 0000229-invite-username shipped in PR [#283](https://github.com/martinmayer-tech/event-storming/pull/283) as version 0.63.0.

| Feature id | Title | PR | ADR | Version |
|-----------|-------|----|-----|---------|
| 0000229-invite-username | An invited person picks a username | [#283](https://github.com/martinmayer-tech/event-storming/pull/283) | [ADR-0233](../docs/adr/0233-account-setup-page.md), [ADR-0234](../docs/adr/0234-usernames-and-renames.md), [ADR-0235](../docs/adr/0235-changed-address-at-setup.md) | 0.63.0 |

### The empty Email field

The field did not come back empty on Keycloak 26.4.7 with either realm file, in curl or in a browser. The Keycloak source fills that page from the stored account. So the live account had no stored address when the page showed, or the live realm's user profile differs from the files. The invite no longer shows that page. The app's set-up page reads the address from the account, and the browser spec proves it through the emailed link. To compare the live profile, run `kcadm.sh get users/profile -r eventstorming` in the identity container.

### What the invited person sees

1. The email "Your invitation to EventStorming" arrives with a link.
2. The link opens "Finish setting up your account", which lists the two steps, and **Continue**.
3. The person sets a password on "Set your password".
4. Keycloak shows "Your account is ready", with **Back to Event Storming**.
5. The person signs in with their email address and the new password.
6. The app shows "Finish setting up your account", with the invited address, a username, and the first and last names.
7. A tick and "Available", or a cross and "Taken. Choose another name." or the rule, follow the username. **Finish set-up** waits for a free name and both names.
8. With the same address, **Finish set-up** opens the app, with the username in the user menu.
9. With a new address, the page reads **Check your inbox**. Sign-in waits until the person uses the link, and **Sign in to get a new link** sends it again.

### What the human does on the live server

1. Run `deploy/server/update.sh` to update to 0.63.0.
2. Run `deploy/server/team-setup.sh` with your user name once more. It adds `account-setup`, turns on username changes, and applies `deploy/server/user-profile.json`. It prints "Usernames follow the policy of user-profile.json, and people may change their own."
3. Invite a test address from **Share**, follow the email, and check the set-up page.
4. For a person an older invite created who never set a password, choose **Resend** on their pending invite.

## Third addition to the twenty-first goal

On 2027-01-01 the human reported from the live server at 0.63.0 that a two-finger drag on a phone doesn't move the board. Feature 0000230-touch-pan shipped in PR [#285](https://github.com/martinmayer-tech/event-storming/pull/285) as version 0.64.0.

| Feature id | Title | PR | ADR | Version |
|-----------|-------|----|-----|---------|
| 0000230-touch-pan | Two fingers move and zoom the board on a phone | [#285](https://github.com/martinmayer-tech/event-storming/pull/285) | [ADR-0236](../docs/adr/0236-two-finger-gestures.md) | 0.64.0 |

### What a person on a phone can do

- Drag with two fingers to move around the board.
- Spread or pinch two fingers to zoom, from 10% to 400%, about the point between them.
- Draw a selection box with one finger as an editor, or pan with one finger as a viewer, as before.
- Put a second finger down during a selection box or a sticky drag. The second finger cancels it, so nothing moves and the selection stays.

### What the human does on the live server

1. Run `deploy/server/update.sh` to update to 0.64.0.
2. Open a board on a phone, and drag and pinch with two fingers.

## Twentieth goal

The goal is complete. The backlog is empty, and the roadmap holds no planned or active row.

### Features

| Feature id | Title | PR | ADR | Version |
|-----------|-------|----|-----|---------|
| 0000192-mcp-bundle-7-gaps | MCP gaps from bundle 7 | [#227](https://github.com/martinmayer-tech/event-storming/pull/227) | [ADR-0201](../docs/adr/0201-twentieth-goal-backlog-split.md), [ADR-0202](../docs/adr/0202-mcp-bundle-7-gaps.md) | 0.49.0 |
| 0000194-export-images | Export a board as an image | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) | [ADR-0203](../docs/adr/0203-board-images.md) | 0.50.0 |
| 0000197-board-images-for-agents | Board images for agents | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) | [ADR-0203](../docs/adr/0203-board-images.md) | 0.50.0 |
| 0000202-pivotal-event-columns | Pivotal event columns | [#232](https://github.com/martinmayer-tech/event-storming/pull/232) | [ADR-0204](../docs/adr/0204-pivotal-event-columns.md) | 0.50.0 |
| 0000203-sticky-look-fixes | Sticky look fixes | [#234](https://github.com/martinmayer-tech/event-storming/pull/234) | [ADR-0205](../docs/adr/0205-sticky-look-fixes.md) | 0.51.0 |
| 0000204-emoji-reactions | Emoji reactions on stickies | [#236](https://github.com/martinmayer-tech/event-storming/pull/236) | [ADR-0206](../docs/adr/0206-emoji-reactions.md) | 0.52.0 |
| 0000205-formats-that-guide | Workshop formats that guide the work | [#238](https://github.com/martinmayer-tech/event-storming/pull/238) | [ADR-0207](../docs/adr/0207-formats-that-guide.md) | 0.53.0 |
| 0000195-export-pdf-poster | Print a board as a PDF poster | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) | [ADR-0208](../docs/adr/0208-poster-and-report.md) | 0.54.0 |
| 0000196-export-wrap-up-report | Wrap-up report | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) | [ADR-0208](../docs/adr/0208-poster-and-report.md) | 0.54.0 |
| 0000206-live-cursors-and-locks | Live cursors, edit outlines, and sticky locks | [#242](https://github.com/martinmayer-tech/event-storming/pull/242) | [ADR-0209](../docs/adr/0209-live-cursors-and-locks.md) | 0.55.0 |
| 0000198-export-snapshots | Board snapshots | [#244](https://github.com/martinmayer-tech/event-storming/pull/244) | [ADR-0210](../docs/adr/0210-board-snapshots.md) | 0.56.0 |
| 0000152-miro-smooth-ui | A canvas UI as smooth as Miro | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | [ADR-0211](../docs/adr/0211-token-renewal-and-smooth-ui-close.md) | 0.57.0 |
| 0000201-agent-token-renewal | Agent token status and renewal | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | [ADR-0211](../docs/adr/0211-token-renewal-and-smooth-ui-close.md) | 0.57.0 |
| 0000207-proximity-voice-and-chat | Voice and chat through the proximity service | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | [ADR-0213](../docs/adr/0213-proximity-voice-and-chat.md) | 0.57.0 |
| 0000208-backup-restore-drill | Daily backups you can trust | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | [ADR-0214](../docs/adr/0214-backup-restore-drill.md) | 0.57.0 |
| 0000209-proximity-realm-and-ci-limits | Proximity realm and CI time limits | [#249](https://github.com/martinmayer-tech/event-storming/pull/249) | [ADR-0213](../docs/adr/0213-proximity-voice-and-chat.md) | 0.58.0 |
| 0000210-quiet-compose-and-cache-warm-up | Quiet updates and one proximity build per CI run | [#252](https://github.com/martinmayer-tech/event-storming/pull/252) | [ADR-0213](../docs/adr/0213-proximity-voice-and-chat.md) | 0.58.0 |
| 0000211-rename-agent-tokens | Rename agent tokens | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | [ADR-0215](../docs/adr/0215-token-rename-short-names-panels-and-version.md) | 0.59.0 |
| 0000212-unavailable-panels | Chat and Voice panels without the proximity service | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | [ADR-0215](../docs/adr/0215-token-rename-short-names-panels-and-version.md) | 0.59.0 |
| 0000213-show-version | Show the product version | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | [ADR-0215](../docs/adr/0215-token-rename-short-names-panels-and-version.md) | 0.59.0 |
| 0000214-direct-and-group-chat | Direct and group chat and voice | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | [ADR-0216](../docs/adr/0216-direct-and-group-chat.md) | 0.59.0 |

Fix 0000202 raised board-model to 0.29.0 and agent-mcp to 0.30.0. The product version stayed 0.50.0, because it follows the highest component version. No ADR has the number 0212.

### Gaps the ADRs record

- [ADR-0201](../docs/adr/0201-twentieth-goal-backlog-split.md): a fault in a bundle of two rows holds back both rows.
- [ADR-0202](../docs/adr/0202-mcp-bundle-7-gaps.md): each tidy that moves anything adds a record to the document, and the board keeps the newest 20. A pivotal event in the middle of a timeline moves every later sticky.
- [ADR-0203](../docs/adr/0203-board-images.md): the server draws text in Inter, and the app uses the system font. Line breaks can differ a little between them. The sync server installs about 10 MB more.
- [ADR-0204](../docs/adr/0204-pivotal-event-columns.md): boards that an earlier batch or tidy laid out keep their clear columns. A person drags such a sticky back under its pivotal event to keep the pair.
- [ADR-0205](../docs/adr/0205-sticky-look-fixes.md): records no gap.
- [ADR-0206](../docs/adr/0206-emoji-reactions.md): reactions travel in the shared document, as ballots do. A member who reads the raw document can see who reacted while the app hides them. A long name clips sooner on a sticky with many reactions.
- [ADR-0207](../docs/adr/0207-formats-that-guide.md): a large board may show long hint counts in Process Modelling and Software Design. Pairing by distance can pair stickies that belong apart. `add_sticky` and `add_stickies` make one more read after each write.
- [ADR-0208](../docs/adr/0208-poster-and-report.md): the poster has no sticky shadows, because svg2pdf.js draws no blur. The PDF writer adds about 490 KB of JavaScript, loaded only on export.
- [ADR-0209](../docs/adr/0209-live-cursors-and-locks.md): a REST or MCP write can fail with 423 for a few seconds, so agents must wait and try again. An old page shows no cursors and takes no locks.
- [ADR-0210](../docs/adr/0210-board-snapshots.md): each snapshot costs up to 8 MiB, so 50 snapshots cap a board at about 400 MiB. A snapshot keeps a person's name after they leave the board.
- [ADR-0211](../docs/adr/0211-token-renewal-and-smooth-ui-close.md): a rotate stops the old secret at once, so an agent drops until someone updates it. An expired token stays visible for 90 days unless someone removes it.
- [ADR-0213](../docs/adr/0213-proximity-voice-and-chat.md): no browser test in this repository covers voice through the proximity service across coturn. A restart of the service clears chat. Each backend gets 600 calls a minute, and many agents that read chat often could reach that cap. An SDK update needs a new file in `vendor/`, a new pinned commit, and a new lockfile. A cache made on a pull request branch can't serve main. So the first main run after a pin change builds the proximity image in each job, and those jobs can meet 429 answers from `public.ecr.aws`. On 2026-12-30, the Chromium job of the first main run of 0000209 failed that way. Since 0000210, one job builds the image once per run, and the other jobs wait for it.
- [ADR-0214](../docs/adr/0214-backup-restore-drill.md): the drill restores into an empty server, so it can't find a backup that fails on a newer schema. The drill needs free disk space about the size of both databases for a few minutes each day.
- [ADR-0215](../docs/adr/0215-token-rename-short-names-panels-and-version.md): earlier chat messages, history entries, and snapshots keep an agent's old name. The width table errs wide, so a narrow name may clip early. A deploy that skips `compose.sh` shows no commit. The page does not warn that a newer version is ready.
- [ADR-0216](../docs/adr/0216-direct-and-group-chat.md): side spaces carry voice only, and direct and group text lives in PostgreSQL. The human had picked side spaces for text too. Each open direct or group voice uses one of a person's 10 proximity connections. Backups now hold private messages. Nobody has tested two spaces in one page in Safari or Firefox.

### What is not live

- The live server runs 0.48.0, and main runs 0.58.0. Every feature of this goal waits for a deploy.
- The live MCP test on 2026-12-30 ran on 0.48.0. The dense layout and the glossary row worked there. Event links, the undoable tidy, and pivotal event columns need 0.49.0 or later.
- The old voice and chat code is gone from main. After a deploy of 0.58.0, the **Voice** and **Chat** panels say they are unavailable. "Turn on voice and chat" in `deploy/server/README.md` turns them on.
- The `backup` service now builds an image, so the deploy runs `compose.sh up -d --build`.
- The first update to 0.57.0 or later needs `compose.sh down` before the `up`, because the network moved to a fixed subnet. `compose.sh up` refuses until then.

### Install day for the proximity service

Install day stays with the human. The agent wrote the guide and deployed nothing. Follow "Turn on voice" in `deploy/server/README.md`. It covers these steps:

1. Add the `chat` and `media` DNS records, and open ports 7881 over TCP and 7882 over UDP.
2. Install the proximity service in `/srv/proximity`, at the commit that `docker-compose.yml` pins.
3. Paste the service's secret into `PROXIMITY_CLIENT_SECRET` in `deploy/server/.env`, and restart the app.

### Process change

- Bundles 1 to 4 each had their own branch, PR, CI run, and records PR.
- The human asked to build more before CI runs. Bundles 5 to 8 shared one branch, one PR, and one CI run.
- Each of bundles 5 to 8 is its own commit with its own records. PR [#246](https://github.com/martinmayer-tech/event-storming/pull/246) merged all four, and PR [#247](https://github.com/martinmayer-tech/event-storming/pull/247) holds their post-merge records.
- Before the push, the agent ran the unit tests, eslint, tsc, and the prose, docs, and build-log checks. It ran only the Playwright specs that each change touched, and CI ran the full browser matrix.
- A failing test in any of the four bundles holds back the shared PR until someone fixes it.
- The 0000207 and 0000208 runs kept no build log. Their logs come from the commit times.
- The longest CI run took 638 seconds against a threshold of 420. The gate reports this breach and does not block.

### CI risk: registry rate limit

`public.ecr.aws` answered 429 when many CI jobs pulled the proximity base image at once. The build steps now try again after 30, 60, and 120 seconds. PR 246 still needed one rerun of a shard. The risk grows with each job that builds the service. A fix is to cache the built proximity image, keyed on the pinned commit. Each job then reads the cache and pulls from the registry only when the pin changes.

### Next goal named by the human

The human named a later SRE goal, to start after this one:

- Safe updates with rollback.
- A rebuild on a new server within a time target.
- Backups more often than daily.

## Shipped features

| Order | Feature id | Title | PR | Version |
|-------|-----------|-------|----|---------|
| 1 | 0000001-walking-skeleton | Walking skeleton | [#1](https://github.com/martinmayer-tech/event-storming/pull/1) | 0.1.0 |
| 2 | 0000002-eventstorming-stickies | EventStorming stickies | [#2](https://github.com/martinmayer-tech/event-storming/pull/2) | 0.2.0 |
| 3 | 0000003-infinite-canvas | Infinite canvas and performance | [#3](https://github.com/martinmayer-tech/event-storming/pull/3) | 0.3.0 |
| 4 | 0000014-ci-sync-metric | CI sync latency metric | [#4](https://github.com/martinmayer-tech/event-storming/pull/4) | 0.3.0 |
| 5 | 0000004-persistence-export | Persistence and JSON exchange | [#5](https://github.com/martinmayer-tech/event-storming/pull/5) | 0.4.0 |
| 6 | 0000005-human-auth | Human sign-in and canvas access | [#6](https://github.com/martinmayer-tech/event-storming/pull/6) | 0.5.0 |
| 7 | 0000006-sync-resilience | Offline, latency, and scale | [#7](https://github.com/martinmayer-tech/event-storming/pull/7) | 0.6.0 |
| 8 | 0000007-agent-api | Agent REST and WebSocket API | [#8](https://github.com/martinmayer-tech/event-storming/pull/8) | 0.7.0 |
| 9 | 0000016-offline-viewer-flake | Offline viewer test wait | [#9](https://github.com/martinmayer-tech/event-storming/pull/9) | 0.7.0 |
| 10 | 0000008-agent-mcp | MCP server for agents | [#10](https://github.com/martinmayer-tech/event-storming/pull/10) | 0.8.0 |
| 11 | 0000009-presence-history | Presence and history | [#11](https://github.com/martinmayer-tech/event-storming/pull/11) | 0.9.0 |
| 12 | 0000010-pain-points-tech-notes | Hotspots, phases, and tech notes | [#12](https://github.com/martinmayer-tech/event-storming/pull/12) | 0.10.0 |
| 13 | 0000011-accessibility | Accessibility | [#13](https://github.com/martinmayer-tech/event-storming/pull/13) | 0.11.0 |
| 14 | 0000015-same-runner-frame-time-gate | Same-runner frame-time gate | [#15](https://github.com/martinmayer-tech/event-storming/pull/15) | 0.11.0 |
| 15 | 0000018-bounded-history-writes | Bounded history writes | [#16](https://github.com/martinmayer-tech/event-storming/pull/16) | 0.12.0 |
| 16 | 0000019-sticky-body-cap | Sticky body cap for escaped JSON | [#17](https://github.com/martinmayer-tech/event-storming/pull/17) | 0.13.0 |
| 17 | 0000020-long-poll-early-wake | Long poll waits the full waitMs | [#18](https://github.com/martinmayer-tech/event-storming/pull/18) | 0.13.1 |
| 18 | 0000021-branch-reset-push | Branch reset push after merge | [#20](https://github.com/martinmayer-tech/event-storming/pull/20) | 0.13.1 |
| 19 | 0000022-performance-gate-time | Faster Performance gate | [#21](https://github.com/martinmayer-tech/event-storming/pull/21) | 0.13.1 |
| 20 | 0000023-mcp-token-renewal | MCP server token renewal | [#22](https://github.com/martinmayer-tech/event-storming/pull/22) | 0.14.0 |
| 21 | 0000024-proximity-text-chat | Proximity text chat | [#23](https://github.com/martinmayer-tech/event-storming/pull/23) | 0.15.0 |
| 22 | 0000025-proximity-voice | Proximity voice | [#24](https://github.com/martinmayer-tech/event-storming/pull/24) | 0.16.0 |
| 23 | 0000026-tutorial-engine | Tutorial engine and first steps | [#26](https://github.com/martinmayer-tech/event-storming/pull/26) | 0.17.0 |
| 24 | 0000027-tutorial-eventstorming | EventStorming session tutorial | [#27](https://github.com/martinmayer-tech/event-storming/pull/27) | 0.18.0 |
| 25 | 0000028-tutorial-collaboration | Collaboration tutorial | [#28](https://github.com/martinmayer-tech/event-storming/pull/28) | 0.19.0 |
| 26 | 0000029-tutorial-proximity | Proximity chat and voice tutorial | [#29](https://github.com/martinmayer-tech/event-storming/pull/29) | 0.20.0 |
| 27 | 0000030-tutorial-voice-listener | Voice step with a listener | [#31](https://github.com/martinmayer-tech/event-storming/pull/31) | 0.21.0 |
| 28 | 0000031-tutorial-reload-events | Tutorial actions survive a reload | [#32](https://github.com/martinmayer-tech/event-storming/pull/32) | 0.22.0 |
| 29 | 0000032-tutorial-progress-sync | Tutorial progress across browsers | [#33](https://github.com/martinmayer-tech/event-storming/pull/33) | 0.23.0 |
| 30 | 0000033-turn-production | Production voice relay | [#34](https://github.com/martinmayer-tech/event-storming/pull/34) | 0.24.0 |
| 31 | 0000034-mcp-start-timing-flake | MCP start test timing | [#36](https://github.com/martinmayer-tech/event-storming/pull/36) | 0.24.0 |
| 32 | 0000035-tutorial-progress-rate-limit | Tutorial progress rate limit | [#37](https://github.com/martinmayer-tech/event-storming/pull/37) | 0.24.0 |
| 33 | 0000036-tutorial-progress-snapshot-size | Progress on large canvases | [#38](https://github.com/martinmayer-tech/event-storming/pull/38) | 0.24.0 |
| 34 | 0000037-mcp-request-timeout | MCP request timeout | [#39](https://github.com/martinmayer-tech/event-storming/pull/39) | 0.24.0 |
| 35 | 0000038-storage-error-codes | Storage error codes | [#40](https://github.com/martinmayer-tech/event-storming/pull/40) | 0.24.0 |
| 36 | 0000039-chat-length-counter | Chat length counter | [#41](https://github.com/martinmayer-tech/event-storming/pull/41) | 0.24.0 |
| 37 | 0000040-chat-store-pruning | Chat store pruning | [#42](https://github.com/martinmayer-tech/event-storming/pull/42) | 0.24.0 |
| 38 | 0000041-undo-sticky-delete | Undo sticky delete | [#43](https://github.com/martinmayer-tech/event-storming/pull/43) | 0.24.0 |
| 39 | 0000042-coturn-start-argument | coturn start argument | [#44](https://github.com/martinmayer-tech/event-storming/pull/44) | 0.24.1 |
| 40 | 0000043-remote-delete-edit-focus | Edit focus after a remote delete | [#45](https://github.com/martinmayer-tech/event-storming/pull/45) | 0.24.1 |
| 41 | 0000044-history-load-older-reset | History load older reset | [#46](https://github.com/martinmayer-tech/event-storming/pull/46) | 0.24.2 |
| 42 | 0000045-share-panel-fresh-list | Share panel fresh list | [#47](https://github.com/martinmayer-tech/event-storming/pull/47) | 0.24.3 |
| 43 | 0000046-sign-out-failure | Sign-out failure message | [#48](https://github.com/martinmayer-tech/event-storming/pull/48) | 0.24.4 |
| 44 | 0000047-canvas-file-round-trip | Canvas file round trip | [#49](https://github.com/martinmayer-tech/event-storming/pull/49) | 0.24.5 |
| 45 | 0000048-sync-server-config-manifest | Sync server configuration in its manifest | [#50](https://github.com/martinmayer-tech/event-storming/pull/50) | 0.24.5 |
| 46 | 0000049-event-stream-expiry-test | Event stream expiry test | [#51](https://github.com/martinmayer-tech/event-storming/pull/51) | 0.24.5 |
| 47 | 0000050-stopped-session-status | Stopped session status | [#52](https://github.com/martinmayer-tech/event-storming/pull/52) | 0.24.6 |
| 48 | 0000051-chat-spec-position-race | Chat spec position race | [#53](https://github.com/martinmayer-tech/event-storming/pull/53) | 0.24.6 |
| 49 | 0000052-stopped-canvas-edits | Stopped canvas edits | [#54](https://github.com/martinmayer-tech/event-storming/pull/54) | 0.24.7 |
| 50 | 0000053-voice-rejoin-after-reconnect | Voice rejoin after reconnect | [#55](https://github.com/martinmayer-tech/event-storming/pull/55) | 0.24.8 |
| 51 | 0000054-panel-catch-up-after-reconnect | Chat and History catch up after reconnect | [#56](https://github.com/martinmayer-tech/event-storming/pull/56) | 0.24.9 |
| 52 | 0000055-agent-add-single-submit | Single submit for Add agent and Invite | [#57](https://github.com/martinmayer-tech/event-storming/pull/57) | 0.24.10 |
| 53 | 0000056-import-status-announcement | Import status announcement | [#58](https://github.com/martinmayer-tech/event-storming/pull/58) | 0.24.11 |
| 54 | 0000057-silent-renewal-retry | Silent renewal retry | [#59](https://github.com/martinmayer-tech/event-storming/pull/59) | 0.24.12 |
| 55 | 0000058-mcp-feed-renewal-retry | MCP change feed renewal retry | [#60](https://github.com/martinmayer-tech/event-storming/pull/60) | 0.24.13 |
| 56 | 0000059-canvas-web-coverage-counts | Canvas web coverage counts | [#61](https://github.com/martinmayer-tech/event-storming/pull/61) | 0.24.14 |
| 57 | 0000060-chat-seq-reset-after-restart | Chat after a server restart | [#62](https://github.com/martinmayer-tech/event-storming/pull/62) | 0.24.15 |
| 58 | 0000061-sticky-id-case | Sticky id case | [#63](https://github.com/martinmayer-tech/event-storming/pull/63) | 0.24.16 |
| 59 | 0000062-undo-delete-one-step | Undo delete one step | [#64](https://github.com/martinmayer-tech/event-storming/pull/64) | 0.24.17 |
| 60 | 0000063-text-length-code-points | Text limits in code points | [#65](https://github.com/martinmayer-tech/event-storming/pull/65) | 0.24.18 |
| 61 | 0000064-far-sticky-centre | Far sticky centring | [#66](https://github.com/martinmayer-tech/event-storming/pull/66) | 0.24.19 |
| 62 | 0000065-nul-text-refused | NUL text in stored records | [#67](https://github.com/martinmayer-tech/event-storming/pull/67) | 0.24.20 |
| 63 | 0000066-far-sticky-export | Far sticky export | [#68](https://github.com/martinmayer-tech/event-storming/pull/68) | 0.24.21 |
| 64 | 0000067-nudge-clamped-position | Nudge clamped position | [#69](https://github.com/martinmayer-tech/event-storming/pull/69) | 0.24.22 |
| 65 | 0000068-reinvite-keeps-streams | Re-invite keeps streams | [#70](https://github.com/martinmayer-tech/event-storming/pull/70) | 0.24.23 |
| 66 | 0000069-owner-email-refresh | Owner email refresh | [#71](https://github.com/martinmayer-tech/event-storming/pull/71) | 0.24.24 |
| 67 | 0000070-blank-agent-name | Blank agent name | [#72](https://github.com/martinmayer-tech/event-storming/pull/72) | 0.24.25 |
| 68 | 0000071-offline-diff-sync | Offline diff sync | [#73](https://github.com/martinmayer-tech/event-storming/pull/73) | 0.24.26 |
| 69 | 0000072-history-delete-merge | History delete merge | [#74](https://github.com/martinmayer-tech/event-storming/pull/74) | 0.24.27 |
| 70 | 0000073-share-panel-refresh | Share panel refresh | [#75](https://github.com/martinmayer-tech/event-storming/pull/75) | 0.24.28 |
| 71 | 0000074-mcp-chat-cursor | MCP chat cursor | [#76](https://github.com/martinmayer-tech/event-storming/pull/76) | 0.24.29 |
| 72 | 0000075-fractional-coordinate-save | Fractional coordinate save | [#77](https://github.com/martinmayer-tech/event-storming/pull/77) | 0.24.30 |
| 73 | 0000076-catch-up-token | Catch-up token | [#78](https://github.com/martinmayer-tech/event-storming/pull/78) | 0.24.31 |
| 74 | 0000077-history-catch-up-upsert | History catch-up upsert | [#79](https://github.com/martinmayer-tech/event-storming/pull/79) | 0.24.32 |
| 75 | 0000078-mcp-history-before-bound | MCP history before bound | [#80](https://github.com/martinmayer-tech/event-storming/pull/80) | 0.24.33 |
| 76 | 0000079-history-catch-up-gap | History catch-up gap | [#81](https://github.com/martinmayer-tech/event-storming/pull/81) | 0.24.34 |
| 77 | 0000080-chat-restart-catch-up | Chat restart catch-up | [#82](https://github.com/martinmayer-tech/event-storming/pull/82) | 0.24.35 |
| 78 | 0000081-sticky-text-length-unit | Sticky text length unit | [#83](https://github.com/martinmayer-tech/event-storming/pull/83) | 0.24.36 |
| 79 | 0000082-chat-body-cap | Chat body cap | [#84](https://github.com/martinmayer-tech/event-storming/pull/84) | 0.24.37 |
| 80 | 0000083-email-lowercase-length | Email lowercase length | [#85](https://github.com/martinmayer-tech/event-storming/pull/85) | 0.24.38 |
| 81 | 0000084-lone-surrogate-storage | Lone surrogate storage | [#86](https://github.com/martinmayer-tech/event-storming/pull/86) | 0.24.39 |
| 82 | 0000085-view-centre-chat-limit | View centre chat limit | [#87](https://github.com/martinmayer-tech/event-storming/pull/87) | 0.24.40 |
| 83 | 0000086-stream-empty-note | Stream empty note | [#88](https://github.com/martinmayer-tech/event-storming/pull/88) | 0.24.41 |
| 84 | 0000087-memory-canvas-unload | Memory canvas unload | [#89](https://github.com/martinmayer-tech/event-storming/pull/89) | 0.24.42 |
| 85 | 0000088-export-case-variant-ids | Export case-variant ids | [#90](https://github.com/martinmayer-tech/event-storming/pull/90) | 0.24.43 |
| 86 | 0000089-history-merge-kind | History merge kind | [#91](https://github.com/martinmayer-tech/event-storming/pull/91) | 0.24.44 |
| 87 | 0000090-mcp-sticky-id-schema-case | MCP sticky id schema case | [#92](https://github.com/martinmayer-tech/event-storming/pull/92) | 0.24.45 |
| 88 | 0000091-sticky-lone-surrogate | Sticky lone surrogate | [#93](https://github.com/martinmayer-tech/event-storming/pull/93) | 0.24.46 |
| 89 | 0000092-progress-stickies-shape | Progress stickies shape | [#94](https://github.com/martinmayer-tech/event-storming/pull/94) | 0.24.47 |
| 90 | 0000093-progress-length-unit | Progress length unit | [#95](https://github.com/martinmayer-tech/event-storming/pull/95) | 0.24.48 |
| 91 | 0000094-memory-invite-order | Memory invite order | [#96](https://github.com/martinmayer-tech/event-storming/pull/96) | 0.24.49 |
| 92 | 0000095-mcp-doc-tool-count | MCP doc tool count | [#97](https://github.com/martinmayer-tech/event-storming/pull/97) | 0.24.50 |
| 93 | 0000096-export-sticky-cap | Export sticky cap | [#98](https://github.com/martinmayer-tech/event-storming/pull/98) | 0.24.51 |
| 94 | 0000097-web-display-name-code-points | Web display name code points | [#99](https://github.com/martinmayer-tech/event-storming/pull/99) | 0.24.52 |
| 95 | 0000098-long-username-kept | Long username kept | [#100](https://github.com/martinmayer-tech/event-storming/pull/100) | 0.24.53 |
| 96 | 0000099-main-config-check-order | Main config check order | [#101](https://github.com/martinmayer-tech/event-storming/pull/101) | 0.24.54 |
| 97 | 0000100-api-index-listen-host | API index listen host | [#102](https://github.com/martinmayer-tech/event-storming/pull/102) | 0.24.55 |
| 98 | 0000101-token-rate-limit-doc | Token rate limit doc | [#103](https://github.com/martinmayer-tech/event-storming/pull/103) | 0.24.56 |
| 99 | 0000102-mcp-agent-token-expiry-doc | MCP agent token expiry doc | [#104](https://github.com/martinmayer-tech/event-storming/pull/104) | 0.24.57 |
| 100 | 0000103-progress-body-limit-doc | Progress body limit doc | [#105](https://github.com/martinmayer-tech/event-storming/pull/105) | 0.24.58 |
| 101 | 0000104-web-subject-utf8-decode | Web subject UTF-8 decode | [#106](https://github.com/martinmayer-tech/event-storming/pull/106) | 0.24.59 |
| 102 | 0000105-sync-server-port-check | Sync server port check | [#107](https://github.com/martinmayer-tech/event-storming/pull/107) | 0.24.60 |
| 103 | 0000106-chat-crlf-line-break | Chat CRLF line break | [#108](https://github.com/martinmayer-tech/event-storming/pull/108) | 0.24.61 |
| 104 | 0000107-mcp-send-chat-check | MCP send chat check | [#109](https://github.com/martinmayer-tech/event-storming/pull/109) | 0.24.62 |
| 105 | 0000108-email-subject-code-points | Email and subject code points | [#110](https://github.com/martinmayer-tech/event-storming/pull/110) | 0.24.63 |
| 106 | 0000109-mcp-import-doc-example | MCP import doc example | [#111](https://github.com/martinmayer-tech/event-storming/pull/111) | 0.24.64 |
| 107 | 0000110-mcp-read-chat-pair-check | MCP read chat pair check | [#112](https://github.com/martinmayer-tech/event-storming/pull/112) | 0.24.65 |
| 108 | 0000111-yjs-single-value-fields | Yjs single-value fields | [#113](https://github.com/martinmayer-tech/event-storming/pull/113) | 0.24.66 |
| 109 | 0000112-health-other-methods | Health other methods | [#114](https://github.com/martinmayer-tech/event-storming/pull/114) | 0.24.67 |
| 110 | 0000113-yjs-sticky-list-content | Yjs sticky list content | [#115](https://github.com/martinmayer-tech/event-storming/pull/115) | 0.24.68 |
| 111 | 0000114-agent-name-email-refused | Agent name email refused | [#116](https://github.com/martinmayer-tech/event-storming/pull/116) | 0.24.69 |
| 112 | 0000115-mcp-url-query-fragment | MCP URL query fragment | [#117](https://github.com/martinmayer-tech/event-storming/pull/117) | 0.24.70 |
| 113 | 0000116-chat-seq-floor-spec | Chat seq floor spec | [#118](https://github.com/martinmayer-tech/event-storming/pull/118) | 0.24.71 |
| 114 | 0000117-mcp-feed-forbidden-ends-access | MCP feed forbidden ends access | [#119](https://github.com/martinmayer-tech/event-storming/pull/119) | 0.24.72 |
| 115 | 0000118-presence-refused-call | Presence refused call | [#120](https://github.com/martinmayer-tech/event-storming/pull/120) | 0.24.73 |
| 116 | 0000121-coturn-certificate-renewal | coturn certificate renewal | [#122](https://github.com/martinmayer-tech/event-storming/pull/122) | 0.24.74 |
| 117 | 0000123-playwright-browser-coverage | Playwright browser coverage | [#123](https://github.com/martinmayer-tech/event-storming/pull/123) | 0.24.75 |
| 118 | 0000126-firefox-canvas-tab-trap | Firefox keyboard test order | [#124](https://github.com/martinmayer-tech/event-storming/pull/124) | 0.24.76 |
| 119 | 0000124-canvas-load-test | Canvas load test | [#125](https://github.com/martinmayer-tech/event-storming/pull/125) | 0.24.77 |
| 120 | 0000125-facilitator-usability-kit | Facilitator usability kit | [#126](https://github.com/martinmayer-tech/event-storming/pull/126) | 0.24.78 |
| 121 | 0000127-mcp-short-token-renewal | MCP short token renewal | [#127](https://github.com/martinmayer-tech/event-storming/pull/127) | 0.24.79 |
| 122 | 0000128-clean-clone-baseline-install | Clean-clone baseline install | [#129](https://github.com/martinmayer-tech/event-storming/pull/129) | 0.24.80 |
| 123 | 0000129-backlog-id-counter-check | Backlog id counter check | [#130](https://github.com/martinmayer-tech/event-storming/pull/130) | 0.24.81 |
| 124 | 0000130-events-stop-late-upgrade | Events stop with a late upgrade | [#131](https://github.com/martinmayer-tech/event-storming/pull/131) | 0.24.82 |
| 125 | 0000131-history-catch-up-after-failure | History catch-up after a failed load | [#132](https://github.com/martinmayer-tech/event-storming/pull/132) | 0.24.83 |
| 126 | 0000132-mcp-chat-trimmed-text | MCP chat trimmed text | [#133](https://github.com/martinmayer-tech/event-storming/pull/133) | 0.24.84 |
| 127 | 0000133-rest-access-recheck | REST access recheck | [#136](https://github.com/martinmayer-tech/event-storming/pull/136) | 0.24.85 |
| 128 | 0000134-awareness-message-limits | Awareness message limits | [#137](https://github.com/martinmayer-tech/event-storming/pull/137) | 0.24.86 |
| 129 | 0000135-signed-in-user-limits | Signed-in user limits | [#138](https://github.com/martinmayer-tech/event-storming/pull/138) | 0.24.87 |
| 130 | 0000136-production-compose-split | Production Compose split | [#139](https://github.com/martinmayer-tech/event-storming/pull/139) | 0.24.88 |
| 131 | 0000137-coturn-upgrade | coturn upgrade | [#140](https://github.com/martinmayer-tech/event-storming/pull/140) | 0.24.89 |
| 132 | 0000138-nginx-upgrade | nginx upgrade | [#141](https://github.com/martinmayer-tech/event-storming/pull/141) | 0.24.90 |
| 133 | 0000139-web-security-headers | Web security headers | [#142](https://github.com/martinmayer-tech/event-storming/pull/142) | 0.24.91 |
| 134 | 0000140-mcp-token-endpoint-check | MCP token endpoint check | [#143](https://github.com/martinmayer-tech/event-storming/pull/143) | 0.24.92 |
| 135 | 0000141-event-stream-url-token | Event stream URL token | [#144](https://github.com/martinmayer-tech/event-storming/pull/144) | 0.24.93 |
| 136 | 0000142-oversized-body-answer | Answer to an oversized upload | [#148](https://github.com/martinmayer-tech/event-storming/pull/148) | 0.24.94 |
| 137 | 0000143-database-test-stability | Stable database and order tests | [#149](https://github.com/martinmayer-tech/event-storming/pull/149) | 0.24.95 |
| 138 | 0000144-live-edit-rate-limit | Limit on live edits | [#150](https://github.com/martinmayer-tech/event-storming/pull/150) | 0.24.96 |
| 139 | 0000145-security-policy | Private security reports | [#151](https://github.com/martinmayer-tech/event-storming/pull/151) | 0.24.97 |
| 140 | 0000146-claude-attribution-settings | Agent attribution settings | [#152](https://github.com/martinmayer-tech/event-storming/pull/152) | 0.24.98 |
| 141 | 0000147-production-rehearsal | Production rehearsal | [#154](https://github.com/martinmayer-tech/event-storming/pull/154) | 0.24.99 |
| 142 | 0000148-server-deployment | Deployment files for one server | [#157](https://github.com/martinmayer-tech/event-storming/pull/157) | 0.24.100 |
| 143 | 0000149-aws-terraform | Terraform for an AWS server | [#158](https://github.com/martinmayer-tech/event-storming/pull/158) | 0.24.101 |
| 144 | 0000150-azure-backup | Encrypted backups in Azure Storage | [#160](https://github.com/martinmayer-tech/event-storming/pull/160) | 0.24.102 |
| 145 | 0000151-ovhcloud-server | Files for an OVHcloud server | [#161](https://github.com/martinmayer-tech/event-storming/pull/161) | 0.24.103 |
| 146 | 0000153-team-roles | Team roles and the team API | [#166](https://github.com/martinmayer-tech/event-storming/pull/166) | 0.24.104 |
| 147 | 0000154-editor-invites | Editors invite people | [#167](https://github.com/martinmayer-tech/event-storming/pull/167) | 0.24.105 |
| 148 | 0000155-admin-centre | The admin centre page | [#168](https://github.com/martinmayer-tech/event-storming/pull/168) | 0.25.0 |
| 149 | 0000156-team-mail | Team mail and server set-up | [#169](https://github.com/martinmayer-tech/event-storming/pull/169) | 0.25.0 |
| 150 | 0000157-team-page-wording | Team page wording | [#172](https://github.com/martinmayer-tech/event-storming/pull/172) | 0.25.1 |
| 151 | 0000158-invitation-email | Invitation email | [#173](https://github.com/martinmayer-tech/event-storming/pull/173) | 0.25.1 |
| 152 | 0000159-team-rules | Team rules | [#175](https://github.com/martinmayer-tech/event-storming/pull/175) | 0.26.0 |
| 153 | 0000160-support-requests | Support requests | [#176](https://github.com/martinmayer-tech/event-storming/pull/176) | 0.27.0 |
| 154 | 0000161-owner-email-change | Owner email change | [#177](https://github.com/martinmayer-tech/event-storming/pull/177) | 0.28.0 |
| 155 | 0000162-right-drag-pan-and-aggregate | Right-drag pan and aggregate octagon | [#179](https://github.com/martinmayer-tech/event-storming/pull/179) | 0.29.0 |
| 159 | 0000163-design-tokens | Design tokens and restyled pages | [#182](https://github.com/martinmayer-tech/event-storming/pull/182) | 0.30.0 |
| 160 | 0000164-sign-in-theme | Sign-in theme | [#184](https://github.com/martinmayer-tech/event-storming/pull/184) | 0.30.0 |
| 161 | 0000165-canvas-home | Canvas names and home page | [#186](https://github.com/martinmayer-tech/event-storming/pull/186) | 0.31.0 |
| 162 | 0000166-account-page | Your account page | [#188](https://github.com/martinmayer-tech/event-storming/pull/188) | 0.32.0 |
| 163 | 0000167-board-chrome | Board chrome | [#190](https://github.com/martinmayer-tech/event-storming/pull/190) | 0.33.0 |
| 164 | 0000168-edit-in-place | Edit stickies in place | [#192](https://github.com/martinmayer-tech/event-storming/pull/192) | 0.34.0 |
| 165 | 0000169-icon-buttons | Icon buttons and click-to-edit titles | [#194](https://github.com/martinmayer-tech/event-storming/pull/194) | 0.35.0 |
| 166 | 0000170-smooth-board | Smooth and responsive board | [#198](https://github.com/martinmayer-tech/event-storming/pull/198) | 0.36.0 |
| 167 | 0000171-book-notation | Book notation | [#200](https://github.com/martinmayer-tech/event-storming/pull/200) | 0.37.0 |
| 168 | 0000172-multi-select | Select many stickies | [#202](https://github.com/martinmayer-tech/event-storming/pull/202) | 0.38.0 |
| 169 | 0000173-pivotal-events | Pivotal events | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) | 0.39.0 |
| 170 | 0000174-lanes-labels-frames | Swimlanes, labels, and frames | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) | 0.39.0 |
| 171 | 0000175-arrow-voting | Arrow voting | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) | 0.40.0 |
| 172 | 0000176-book-tutorial | Tutorial follows the book | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) | 0.41.0 |
| 173 | 0000177-facilitator-controls | Facilitator controls | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) | 0.40.0 |
| 174 | 0000178-board-templates | Board templates | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) | 0.41.0 |
| 175 | 0000179-walkthrough-progress | Walk-through progress | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) | 0.40.0 |
| 176 | 0000180-authors-and-pins | Author colours and interest pins | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) | 0.40.0 |
| 177 | 0000181-glossary-and-wrap-up | Glossary, rephrase flag, and wrap-up | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) | 0.41.0 |
| 178 | 0000182-connectors | Connectors | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) | 0.39.0 |
| 179 | 0000183-mcp-board-building | MCP board-building tools | [#211](https://github.com/martinmayer-tech/event-storming/pull/211) | 0.42.0 |
| 180 | 0000184-mcp-facilitation-prompts | MCP facilitation prompts | [#211](https://github.com/martinmayer-tech/event-storming/pull/211) | 0.42.0 |
| 181 | 0000185-agent-batch-polish | Agent batch polish | [#213](https://github.com/martinmayer-tech/event-storming/pull/213) | 0.43.0 |
| 182 | 0000186-mcp-web-address | MCP web address | [#215](https://github.com/martinmayer-tech/event-storming/pull/215) | 0.44.0 |
| 183 | 0000191-mcp-feedback-fixes | MCP feedback fixes | [#217](https://github.com/martinmayer-tech/event-storming/pull/217) | 0.45.0 |
| 184 | 0000193-pivotal-events-and-formats | Pivotal events and formats | [#220](https://github.com/martinmayer-tech/event-storming/pull/220) | 0.46.0 |
| 185 | 0000199-pivotal-boundaries | Pivotal boundaries | [#223](https://github.com/martinmayer-tech/event-storming/pull/223) | 0.47.0 |
| 186 | 0000200-dense-layout | Dense layout | [#225](https://github.com/martinmayer-tech/event-storming/pull/225) | 0.48.0 |
| 187 | 0000192-mcp-bundle-7-gaps | MCP gaps from bundle 7 | [#227](https://github.com/martinmayer-tech/event-storming/pull/227) | 0.49.0 |
| 188 | 0000194-export-images | Export a board as an image | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) | 0.50.0 |
| 189 | 0000197-board-images-for-agents | Board images for agents | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) | 0.50.0 |
| 190 | 0000202-pivotal-event-columns | Pivotal event columns | [#232](https://github.com/martinmayer-tech/event-storming/pull/232) | 0.50.0 |
| 191 | 0000203-sticky-look-fixes | Sticky look fixes | [#234](https://github.com/martinmayer-tech/event-storming/pull/234) | 0.51.0 |
| 192 | 0000204-emoji-reactions | Emoji reactions on stickies | [#236](https://github.com/martinmayer-tech/event-storming/pull/236) | 0.52.0 |
| 193 | 0000205-formats-that-guide | Workshop formats that guide the work | [#238](https://github.com/martinmayer-tech/event-storming/pull/238) | 0.53.0 |
| 194 | 0000195-export-pdf-poster | Print a board as a PDF poster | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) | 0.54.0 |
| 195 | 0000196-export-wrap-up-report | Wrap-up report | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) | 0.54.0 |
| 196 | 0000206-live-cursors-and-locks | Live cursors, edit outlines, and sticky locks | [#242](https://github.com/martinmayer-tech/event-storming/pull/242) | 0.55.0 |
| 197 | 0000198-export-snapshots | Board snapshots | [#244](https://github.com/martinmayer-tech/event-storming/pull/244) | 0.56.0 |
| 198 | 0000152-miro-smooth-ui | A canvas UI as smooth as Miro | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | 0.57.0 |
| 199 | 0000201-agent-token-renewal | Agent token status and renewal | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | 0.57.0 |
| 200 | 0000207-proximity-voice-and-chat | Voice and chat through the proximity service | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | 0.57.0 |
| 201 | 0000208-backup-restore-drill | Daily backups you can trust | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) | 0.57.0 |
| 202 | 0000209-proximity-realm-and-ci-limits | Proximity realm and CI time limits | [#249](https://github.com/martinmayer-tech/event-storming/pull/249) | 0.58.0 |
| 203 | 0000210-quiet-compose-and-cache-warm-up | Quiet updates and one proximity build per CI run | [#252](https://github.com/martinmayer-tech/event-storming/pull/252) | 0.58.0 |
| 204 | 0000211-rename-agent-tokens | Rename agent tokens | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | 0.59.0 |
| 205 | 0000212-unavailable-panels | Chat and Voice panels without the proximity service | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | 0.59.0 |
| 206 | 0000213-show-version | Show the product version | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | 0.59.0 |
| 207 | 0000214-direct-and-group-chat | Direct and group chat and voice | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) | 0.59.0 |
| 219 | 0000226-sre-safe-ops | Safe updates, fast rebuilds, and hourly backups | [#277](https://github.com/martinmayer-tech/event-storming/pull/277) | 0.61.1 |
| 221 | 0000228-board-invite-email | A board invite sends an email | [#281](https://github.com/martinmayer-tech/event-storming/pull/281) | 0.62.0 |
| 222 | 0000229-invite-username | An invited person picks a username | [#283](https://github.com/martinmayer-tech/event-storming/pull/283) | 0.63.0 |
| 223 | 0000230-touch-pan | Two fingers move and zoom the board on a phone | [#285](https://github.com/martinmayer-tech/event-storming/pull/285) | 0.64.0 |

## Decisions

| ADR | Title | Decided by |
|-----|-------|-----------|
| [ADR-0001](../docs/adr/0001-roadmap-feature-split.md) | Roadmap feature split | agent |
| [ADR-0002](../docs/adr/0002-canvas-library-pixijs.md) | Canvas library PixiJS | agent |
| [ADR-0003](../docs/adr/0003-canvas-document-schema.md) | Canvas document schema and ownership | agent |
| [ADR-0004](../docs/adr/0004-workspace-and-ci-topology.md) | Workspace layout and CI topology | agent |
| [ADR-0005](../docs/adr/0005-pack-tests-path-check.md) | Run the pack suite only when a PR changes the pack | human (option a), recorded by the agent |
| [ADR-0006](../docs/adr/0006-eventstorming-legend.md) | EventStorming legend | agent |
| [ADR-0007](../docs/adr/0007-sticky-kind-field.md) | Sticky kind field | agent |
| [ADR-0008](../docs/adr/0008-local-viewport-and-culling.md) | Local viewport and culling | agent |
| [ADR-0009](../docs/adr/0009-performance-suites-and-baseline.md) | Performance suites and baseline | agent |
| [ADR-0010](../docs/adr/0010-node-clients-for-sync-latency.md) | Node clients for the sync latency metric | agent |
| [ADR-0011](../docs/adr/0011-postgresql-canvas-storage.md) | PostgreSQL canvas storage | agent |
| [ADR-0012](../docs/adr/0012-canvas-json-format.md) | Canvas JSON format and merge import | agent |
| [ADR-0013](../docs/adr/0013-oidc-sign-in-and-token-check.md) | OpenID Connect sign-in and token check | agent |
| [ADR-0014](../docs/adr/0014-canvas-membership-and-roles.md) | Canvas membership and roles | agent |
| [ADR-0015](../docs/adr/0015-sharing-api-and-origin-allowlist.md) | Sharing API and origin allowlist | agent |
| [ADR-0016](../docs/adr/0016-reconnect-and-token-renewal.md) | Reconnect and token renewal | agent |
| [ADR-0017](../docs/adr/0017-local-canvas-copy-in-indexeddb.md) | Local canvas copy in IndexedDB | agent |
| [ADR-0018](../docs/adr/0018-latency-and-convergence-proofs.md) | Latency and convergence proofs | agent |
| [ADR-0019](../docs/adr/0019-agent-tokens.md) | Agent tokens | agent |
| [ADR-0020](../docs/adr/0020-server-side-update-validation.md) | Server-side update validation | agent |
| [ADR-0021](../docs/adr/0021-agent-rest-and-event-stream.md) | Agent REST API and event stream | agent |
| [ADR-0022](../docs/adr/0022-mcp-server-for-agents.md) | MCP server for agents | agent |
| [ADR-0023](../docs/adr/0023-presence-and-history.md) | Presence and history | agent |
| [ADR-0024](../docs/adr/0024-phases-and-technology-notes.md) | Phases and technology notes | agent |
| [ADR-0025](../docs/adr/0025-keyboard-access-and-kind-shapes.md) | Keyboard access and kind shapes | agent |
| [ADR-0026](../docs/adr/0026-backlog-roadmap-order.md) | Backlog roadmap order | agent |
| [ADR-0027](../docs/adr/0027-same-runner-frame-time-gate.md) | Same-runner frame-time gate | agent |
| [ADR-0028](../docs/adr/0028-bounded-history-writes.md) | Bounded history writes | agent |
| [ADR-0029](../docs/adr/0029-sticky-body-cap.md) | Sticky body cap | agent |
| [ADR-0030](../docs/adr/0030-long-poll-deadline.md) | Long poll deadline | agent |
| [ADR-0031](../docs/adr/0031-third-goal-roadmap-order.md) | Third goal roadmap order | agent |
| [ADR-0032](../docs/adr/0032-branch-reset-race-fallback.md) | Branch reset race fallback | agent |
| [ADR-0033](../docs/adr/0033-shorter-performance-gate.md) | Shorter Performance gate | agent |
| [ADR-0034](../docs/adr/0034-mcp-token-renewal.md) | MCP token renewal | agent |
| [ADR-0035](../docs/adr/0035-proximity-text-chat.md) | Proximity text chat | agent |
| [ADR-0036](../docs/adr/0036-proximity-voice.md) | Proximity voice | agent |
| [ADR-0037](../docs/adr/0037-fourth-goal-tutorial-split.md) | Fourth goal tutorial split | agent |
| [ADR-0038](../docs/adr/0038-tutorial-engine.md) | Tutorial engine with local progress | agent |
| [ADR-0039](../docs/adr/0039-tutorial-session-steps.md) | Tutorial session steps and progress by step id | agent |
| [ADR-0040](../docs/adr/0040-tutorial-activity-signals.md) | Tutorial activity signals for collaboration steps | agent |
| [ADR-0041](../docs/adr/0041-tutorial-proximity-steps.md) | Tutorial proximity steps from chat and voice events | agent |
| [ADR-0042](../docs/adr/0042-fifth-goal-roadmap-order.md) | Fifth goal roadmap order | agent |
| [ADR-0043](../docs/adr/0043-voice-step-heard-from-link-stats.md) | Voice step completes when link stats show a listener | agent |
| [ADR-0044](../docs/adr/0044-tutorial-progress-keeps-step-actions.md) | Tutorial progress keeps the actions of the current step | agent |
| [ADR-0045](../docs/adr/0045-tutorial-progress-on-sync-server.md) | Tutorial progress on the sync server | agent |
| [ADR-0046](../docs/adr/0046-production-coturn-override.md) | Production coturn through a Compose override | agent |
| [ADR-0047](../docs/adr/0047-sixth-goal-roadmap-order.md) | Sixth goal roadmap order | agent |
| [ADR-0048](../docs/adr/0048-mcp-config-check-first.md) | MCP config check before server modules | agent |
| [ADR-0049](../docs/adr/0049-tutorial-progress-write-limit.md) | Tutorial progress write limit | agent |
| [ADR-0050](../docs/adr/0050-trimmed-tutorial-progress.md) | Trimmed tutorial progress on large canvases | agent |
| [ADR-0051](../docs/adr/0051-mcp-request-timeout.md) | MCP request timeout | agent |
| [ADR-0052](../docs/adr/0052-storage-error-codes.md) | Storage error codes | agent |
| [ADR-0053](../docs/adr/0053-chat-length-counter.md) | Chat length counter | agent |
| [ADR-0054](../docs/adr/0054-chat-store-pruning.md) | Chat store pruning | agent |
| [ADR-0055](../docs/adr/0055-decisions-index-word-limit.md) | Decisions index word limit | agent |
| [ADR-0056](../docs/adr/0056-undo-sticky-delete.md) | Undo sticky delete | agent |
| [ADR-0057](../docs/adr/0057-coturn-empty-config-file.md) | coturn starts from an empty configuration file | agent |
| [ADR-0058](../docs/adr/0058-sixth-goal-second-review.md) | Sixth goal second review order | agent |
| [ADR-0059](../docs/adr/0059-remote-delete-edit-focus.md) | Edit focus after a remote delete | agent |
| [ADR-0060](../docs/adr/0060-history-load-older-reset.md) | History load older reset on open | agent |
| [ADR-0061](../docs/adr/0061-share-panel-fresh-list.md) | Share panel fresh list | agent |
| [ADR-0062](../docs/adr/0062-sign-out-failure.md) | Sign-out failure | agent |
| [ADR-0063](../docs/adr/0063-canvas-file-round-trip.md) | Canvas file round trip | agent |
| [ADR-0064](../docs/adr/0064-sync-server-config-manifest.md) | Sync server configuration in its manifest | agent |
| [ADR-0065](../docs/adr/0065-event-stream-expiry-test.md) | Event stream expiry test | agent |
| [ADR-0066](../docs/adr/0066-stopped-session-status.md) | Stopped session status | agent |
| [ADR-0067](../docs/adr/0067-chat-spec-position-race.md) | Chat spec position race | agent |
| [ADR-0068](../docs/adr/0068-stopped-canvas-edits.md) | Stopped canvas edits | agent |
| [ADR-0069](../docs/adr/0069-voice-rejoin-after-reconnect.md) | Voice rejoin after reconnect | agent |
| [ADR-0070](../docs/adr/0070-panel-catch-up-after-reconnect.md) | Panel catch-up after reconnect | agent |
| [ADR-0071](../docs/adr/0071-share-panel-single-submit.md) | Share panel single submit | agent |
| [ADR-0072](../docs/adr/0072-import-status-announcement.md) | Import status announcement | agent |
| [ADR-0073](../docs/adr/0073-silent-renewal-retry.md) | Silent renewal retry | agent |
| [ADR-0074](../docs/adr/0074-mcp-feed-renewal-retry.md) | MCP change feed renewal retry | agent |
| [ADR-0075](../docs/adr/0075-coverage-count-guard.md) | Coverage count guard | agent |
| [ADR-0076](../docs/adr/0076-chat-reset-after-restart.md) | Chat reset after a restart | agent |
| [ADR-0077](../docs/adr/0077-sticky-id-case.md) | Sticky id case | agent |
| [ADR-0078](../docs/adr/0078-undo-delete-one-step.md) | Undo delete one step | agent |
| [ADR-0079](../docs/adr/0079-text-limits-in-code-points.md) | Text limits in code points | agent |
| [ADR-0080](../docs/adr/0080-sticky-coordinate-range.md) | Sticky coordinate range | agent |
| [ADR-0081](../docs/adr/0081-nul-in-stored-text.md) | NUL in stored text | agent |
| [ADR-0082](../docs/adr/0082-export-clamps-coordinates.md) | Export clamps coordinates | agent |
| [ADR-0083](../docs/adr/0083-move-target-per-axis.md) | Move target per axis | agent |
| [ADR-0084](../docs/adr/0084-close-cause.md) | Close cause | agent |
| [ADR-0085](../docs/adr/0085-member-email-refresh.md) | Member email refresh | agent |
| [ADR-0086](../docs/adr/0086-visible-agent-name.md) | Visible agent name | agent |
| [ADR-0087](../docs/adr/0087-yjs-socket-cap.md) | Yjs socket cap | agent |
| [ADR-0088](../docs/adr/0088-history-merge-target.md) | History merge target | agent |
| [ADR-0089](../docs/adr/0089-share-panel-refresh.md) | Share panel refresh after refusal | agent |
| [ADR-0090](../docs/adr/0090-mcp-chat-cursor.md) | MCP chat cursor type | agent |
| [ADR-0091](../docs/adr/0091-coordinate-input-step.md) | Coordinate input step | agent |
| [ADR-0092](../docs/adr/0092-rest-token-renewal.md) | REST token renewal | agent |
| [ADR-0093](../docs/adr/0093-history-catch-up-upsert.md) | History catch-up upsert | agent |
| [ADR-0094](../docs/adr/0094-mcp-history-before-bound.md) | MCP history before bound | agent |
| [ADR-0095](../docs/adr/0095-history-catch-up-gap.md) | History catch-up gap | agent |
| [ADR-0096](../docs/adr/0096-chat-restart-catch-up.md) | Chat restart catch-up | agent |
| [ADR-0097](../docs/adr/0097-sticky-text-length-unit.md) | Sticky text length unit | agent |
| [ADR-0098](../docs/adr/0098-chat-body-cap.md) | Chat body cap | agent |
| [ADR-0099](../docs/adr/0099-email-lowercase-length.md) | Email lowercase length | agent |
| [ADR-0100](../docs/adr/0100-lone-surrogate-storage.md) | Lone surrogate storage | agent |
| [ADR-0101](../docs/adr/0101-view-centre-chat-limit.md) | View centre chat limit | agent |
| [ADR-0102](../docs/adr/0102-stream-empty-note.md) | Stream empty note | agent |
| [ADR-0103](../docs/adr/0103-memory-canvas-unload.md) | Memory canvas unload | agent |
| [ADR-0104](../docs/adr/0104-export-case-variant-ids.md) | Export case-variant ids | agent |
| [ADR-0105](../docs/adr/0105-history-merge-kind.md) | History merge kind | agent |
| [ADR-0106](../docs/adr/0106-mcp-sticky-id-schema-case.md) | MCP sticky id schema case | agent |
| [ADR-0107](../docs/adr/0107-sticky-lone-surrogate.md) | Sticky lone surrogate | agent |
| [ADR-0108](../docs/adr/0108-progress-stickies-shape.md) | Progress stickies shape | agent |
| [ADR-0109](../docs/adr/0109-progress-length-unit.md) | Progress length unit | agent |
| [ADR-0110](../docs/adr/0110-memory-invite-order.md) | Memory invite order | agent |
| [ADR-0111](../docs/adr/0111-mcp-doc-tool-count.md) | MCP doc tool count | agent |
| [ADR-0112](../docs/adr/0112-export-sticky-cap.md) | Export sticky cap | agent |
| [ADR-0113](../docs/adr/0113-web-display-name-code-points.md) | Web display name code points | agent |
| [ADR-0114](../docs/adr/0114-long-username-kept.md) | Long username kept | agent |
| [ADR-0115](../docs/adr/0115-main-config-check-order.md) | Main config check order | agent |
| [ADR-0116](../docs/adr/0116-api-index-listen-host.md) | API index listen host | agent |
| [ADR-0117](../docs/adr/0117-token-rate-limit-doc.md) | Token rate limit doc | agent |
| [ADR-0118](../docs/adr/0118-mcp-agent-token-expiry-doc.md) | MCP agent token expiry doc | agent |
| [ADR-0119](../docs/adr/0119-progress-body-limit-doc.md) | Progress body limit doc | agent |
| [ADR-0120](../docs/adr/0120-web-subject-utf8-decode.md) | Web subject UTF-8 decode | agent |
| [ADR-0121](../docs/adr/0121-sync-server-port-check.md) | Sync server port check | agent |
| [ADR-0122](../docs/adr/0122-chat-crlf-line-break.md) | Chat CRLF line break | agent |
| [ADR-0123](../docs/adr/0123-mcp-send-chat-check.md) | MCP send chat check | agent |
| [ADR-0124](../docs/adr/0124-email-subject-code-points.md) | Email and subject code points | agent |
| [ADR-0125](../docs/adr/0125-mcp-import-doc-example.md) | MCP import doc example | agent |
| [ADR-0126](../docs/adr/0126-mcp-read-chat-pair-check.md) | MCP read chat pair check | agent |
| [ADR-0127](../docs/adr/0127-yjs-single-value-fields.md) | Yjs single-value fields | agent |
| [ADR-0128](../docs/adr/0128-health-other-methods.md) | Health other methods | agent |
| [ADR-0129](../docs/adr/0129-yjs-sticky-list-content.md) | Yjs sticky list content | agent |
| [ADR-0130](../docs/adr/0130-agent-name-email-refused.md) | Agent name email refused | agent |
| [ADR-0131](../docs/adr/0131-mcp-url-query-fragment.md) | MCP URL query fragment | agent |
| [ADR-0132](../docs/adr/0132-chat-seq-floor-spec.md) | Chat seq floor spec | agent |
| [ADR-0133](../docs/adr/0133-mcp-feed-forbidden-ends-access.md) | MCP feed forbidden ends access | agent |
| [ADR-0134](../docs/adr/0134-presence-refused-call.md) | Presence refused call | agent |
| [ADR-0135](../docs/adr/0135-eighth-goal-roadmap-order.md) | Eighth goal roadmap order | agent |
| [ADR-0136](../docs/adr/0136-coturn-certificate-reload.md) | coturn certificate reload | agent |
| [ADR-0137](../docs/adr/0137-three-browser-engines.md) | Three browser engines | agent |
| [ADR-0138](../docs/adr/0138-tab-direction-in-keyboard-test.md) | Tab direction in the keyboard test | agent |
| [ADR-0139](../docs/adr/0139-canvas-load-test.md) | Canvas load test | agent |
| [ADR-0140](../docs/adr/0140-facilitator-usability-kit.md) | Facilitator usability kit | agent |
| [ADR-0141](../docs/adr/0141-mcp-short-token-renewal.md) | MCP short token renewal | agent |
| [ADR-0142](../docs/adr/0142-ninth-goal-roadmap-order.md) | Ninth goal roadmap order | agent |
| [ADR-0143](../docs/adr/0143-clean-clone-baseline-install.md) | Clean-clone baseline install | agent |
| [ADR-0144](../docs/adr/0144-id-counter-floor.md) | Id counter floor | agent |
| [ADR-0145](../docs/adr/0145-events-stop-late-upgrade.md) | Events stop with a late upgrade | agent |
| [ADR-0146](../docs/adr/0146-history-catch-up-after-failure.md) | History catch-up after a failed load | agent |
| [ADR-0147](../docs/adr/0147-mcp-chat-trimmed-text.md) | MCP chat trimmed text | agent |
| [ADR-0148](../docs/adr/0148-tenth-goal-roadmap-order.md) | Tenth goal roadmap order | agent |
| [ADR-0149](../docs/adr/0149-rest-access-recheck.md) | REST access recheck | agent |
| [ADR-0150](../docs/adr/0150-awareness-message-limits.md) | Awareness message limits | agent |
| [ADR-0151](../docs/adr/0151-limits-for-signed-in-users.md) | Limits for signed-in users | agent |
| [ADR-0152](../docs/adr/0152-production-compose-without-development-services.md) | Production Compose without development services | agent |
| [ADR-0153](../docs/adr/0153-coturn-release-and-relay-limits.md) | coturn release and relay limits | agent |
| [ADR-0154](../docs/adr/0154-pin-the-nginx-release.md) | Pin the nginx release | agent |
| [ADR-0155](../docs/adr/0155-browser-security-headers.md) | Browser security headers | agent |
| [ADR-0156](../docs/adr/0156-mcp-token-endpoint-transport.md) | MCP token endpoint transport | agent |
| [ADR-0157](../docs/adr/0157-event-stream-token-in-headers-only.md) | Event stream token in headers only | agent |
| [ADR-0158](../docs/adr/0158-eleventh-goal-roadmap-order.md) | Eleventh goal roadmap order | agent |
| [ADR-0159](../docs/adr/0159-answer-to-an-oversized-upload.md) | Answer to an oversized upload | agent |
| [ADR-0160](../docs/adr/0160-creation-order-and-a-paused-database.md) | Creation order and a paused database | agent |
| [ADR-0161](../docs/adr/0161-pace-of-live-messages.md) | Pace of live messages | agent |
| [ADR-0162](../docs/adr/0162-private-security-reports.md) | Private security reports | agent |
| [ADR-0163](../docs/adr/0163-agent-attribution-settings.md) | Agent attribution settings | agent |
| [ADR-0164](../docs/adr/0164-production-rehearsal-and-relay-address.md) | Production rehearsal and relay address | agent |
| [ADR-0165](../docs/adr/0165-deployment-on-one-server.md) | Deployment on one server | agent |
| [ADR-0166](../docs/adr/0166-terraform-for-lightsail.md) | Terraform for Lightsail | agent |
| [ADR-0167](../docs/adr/0167-encrypted-backups-in-azure.md) | Encrypted backups in Azure Storage | agent |
| [ADR-0168](../docs/adr/0168-ovhcloud-server.md) | OVHcloud server | agent |
| [ADR-0169](../docs/adr/0169-team-roles-in-keycloak.md) | Team roles in Keycloak | human (roles, removal, inheritor, and first password), recorded by agent |
| [ADR-0170](../docs/adr/0170-editors-invite-new-people.md) | Editors invite new people | human, recorded by agent |
| [ADR-0171](../docs/adr/0171-team-page.md) | The team page | agent |
| [ADR-0172](../docs/adr/0172-team-mail-and-server-setup.md) | Team mail and server set-up | agent |
| [ADR-0173](../docs/adr/0173-invitation-email.md) | Invitation email | agent, on the human's request |
| [ADR-0174](../docs/adr/0174-team-rules.md) | Team rules | the human, with the agent |
| [ADR-0175](../docs/adr/0175-support-requests.md) | Support requests and the server's own mail | the human, with the agent |
| [ADR-0176](../docs/adr/0176-owner-email-change.md) | Owner email change | the human, with the agent |
| [ADR-0177](../docs/adr/0177-right-drag-pan-and-aggregate-octagon.md) | Right-drag pan and the aggregate octagon | the human, with the agent |
| [ADR-0178](../docs/adr/0178-eighteenth-goal-ui-split.md) | Eighteenth goal UI split | agent |
| [ADR-0179](../docs/adr/0179-design-tokens-and-restyled-pages.md) | Design tokens and the restyled team pages | the agent, from the design the human approved |
| [ADR-0180](../docs/adr/0180-sign-in-theme.md) | Sign-in theme | the agent, from the design the human approved |
| [ADR-0181](../docs/adr/0181-canvas-names-and-home-page.md) | Canvas names and the home page | the agent, from the design the human approved |
| [ADR-0182](../docs/adr/0182-account-page.md) | Your account page | the agent, from the design the human approved |
| [ADR-0183](../docs/adr/0183-board-chrome.md) | Board chrome | the agent, from the design the human approved |
| [ADR-0184](../docs/adr/0184-edit-in-place.md) | Edit stickies in place | the agent, from the design the human approved |
| [ADR-0185](../docs/adr/0185-icon-buttons.md) | Icon buttons and titles renamed in place | the agent, from the human's request |
| [ADR-0186](../docs/adr/0186-smooth-board.md) | A smooth board that draws only what shows | the agent, from the human's request |
| [ADR-0187](../docs/adr/0187-nineteenth-goal-book-split.md) | Nineteenth goal book split | agent |
| [ADR-0188](../docs/adr/0188-book-notation.md) | Book notation, a kind picker with icons, and kind guides | the agent, from the nineteenth goal and the human's requests |
| [ADR-0189](../docs/adr/0189-multi-select.md) | Select many stickies and act on them as a group | the agent, from the nineteenth goal |
| [ADR-0190](../docs/adr/0190-board-objects.md) | Pivotal events, lanes, labels, frames, and connectors | the agent, from the nineteenth goal |
| [ADR-0191](../docs/adr/0191-workshop-running.md) | Workshop running | the agent, from the nineteenth goal |
| [ADR-0192](../docs/adr/0192-faster-ci.md) | Faster CI | the agent, from the human's request |
| [ADR-0193](../docs/adr/0193-guided-content.md) | Guided content | the agent, from the bundles the human approved |
| [ADR-0194](../docs/adr/0194-mcp-and-team-tokens.md) | MCP board building, facilitation prompts, and team tokens | the agent, from the bundle the human approved |
| [ADR-0195](../docs/adr/0195-agent-batch-polish.md) | Agent batch polish | the agent, from four gaps the human named |
| [ADR-0196](../docs/adr/0196-mcp-web-address.md) | The MCP server takes the web address | the agent, from the human's request |
| [ADR-0197](../docs/adr/0197-mcp-feedback-fixes.md) | Agent batches land as finished work on a tidy board | the agent, from the main choices the human set |
| [ADR-0198](../docs/adr/0198-pivotal-events-and-formats.md) | Workshop formats, and pivotal events that name no phase | the agent, from the human's request to follow the book |
| [ADR-0199](../docs/adr/0199-pivotal-boundaries.md) | Pivotal boundaries, fitted text, and a freeform norm | the agent, from the human's request to follow the book |
| [ADR-0200](../docs/adr/0200-dense-layout.md) | A dense wall for agent batches, and a tight grid for Tidy up | the agent, from the option the human chose |
| [ADR-0201](../docs/adr/0201-twentieth-goal-backlog-split.md) | Twentieth goal backlog split | agent |
| [ADR-0202](../docs/adr/0202-mcp-bundle-7-gaps.md) | Event links, a glossary row, free pivotal columns, and undoable agent moves | the agent, from the twentieth goal |
| [ADR-0203](../docs/adr/0203-board-images.md) | Board images from one shared renderer | the agent, from the twentieth goal |
| [ADR-0204](../docs/adr/0204-pivotal-event-columns.md) | A pivotal event's stickies stack in its own column | the agent, from the human's report |
| [ADR-0205](../docs/adr/0205-sticky-look-fixes.md) | The author's name turns with a diamond, Agent: replaces the spark, and the aggregate turns pale teal | the human, with the agent |
| [ADR-0206](../docs/adr/0206-emoji-reactions.md) | Emoji reactions on stickies | the agent, from the human's request |
| [ADR-0207](../docs/adr/0207-formats-that-guide.md) | Workshop formats that guide the work | the agent, from the human's request |
| [ADR-0208](../docs/adr/0208-poster-and-report.md) | PDF posters and the wrap-up report | the agent, from the twentieth goal |
| [ADR-0209](../docs/adr/0209-live-cursors-and-locks.md) | Live cursors, edit outlines, and sticky locks | the agent, within limits the human set |
| [ADR-0210](../docs/adr/0210-board-snapshots.md) | Board snapshots at points in time | the agent, from the twentieth goal |
| [ADR-0211](../docs/adr/0211-token-renewal-and-smooth-ui-close.md) | Agent token status, rotation, and renewal, and the close of the smooth UI entry | the agent, from the twentieth goal |
| [ADR-0213](../docs/adr/0213-proximity-voice-and-chat.md) | Voice and chat through the proximity service | the human and the agent |
| [ADR-0214](../docs/adr/0214-backup-restore-drill.md) | Daily backups you can trust | the agent, from the bundle the human added |
| [ADR-0215](../docs/adr/0215-token-rename-short-names-panels-and-version.md) | Rename agent tokens, clip long names on stickies, fix the unavailable Chat panel, and show the version | the agent, from the rows the human added |
| [ADR-0216](../docs/adr/0216-direct-and-group-chat.md) | Direct and group chat and voice | the agent, from the human's choices on 2026-12-30 |
| [ADR-0226](../docs/adr/0226-update-with-rollback.md) | Update with rollback | agent |
| [ADR-0227](../docs/adr/0227-rebuild-time-target.md) | Rebuild within 60 minutes | agent |
| [ADR-0228](../docs/adr/0228-hourly-backups.md) | Backups every hour | agent |
| [ADR-0229](../docs/adr/0229-ci-lanes-move-nothing.md) | CI lanes unchanged | agent |
| [ADR-0231](../docs/adr/0231-board-guests.md) | Board guests | agent, from the human's rules on 2027-01-01 |
| [ADR-0232](../docs/adr/0232-invite-delivery.md) | Invite emails | agent |
| [ADR-0233](../docs/adr/0233-account-setup-page.md) | Set-up page | agent, from the human's answers on 2027-01-01 |
| [ADR-0234](../docs/adr/0234-usernames-and-renames.md) | Usernames | agent, from the human's answers on 2027-01-01 |
| [ADR-0235](../docs/adr/0235-changed-address-at-setup.md) | Set-up address | agent, from the human's rule on 2027-01-01 |
| [ADR-0236](../docs/adr/0236-two-finger-gestures.md) | Two-finger gestures | agent, from the human's report on 2027-01-01 |

## Stops

| Feature id | Stop | Resolution |
|-----------|------|-----------|
| 0000021-branch-reset-push | North-star conflict: the PR changed the pack, so CI ran the pack suite, and 5 inherited pack tests failed against ADR-0005 | The human chose to fix the 5 pack tests in this project and added WebRTC to the stack |
| 0000033-turn-production | GitHub access dropped during the CI wait for PR #34 | The human reconnected GitHub, and the merge went ahead |

## Open items

- The backlog holds no entries.
- The roadmap holds 3 dropped rows: 0000119, 0000120, and 0000122. They repeated shipped rows 0000035, 0000042, and 0000034.
- The usability sessions wait for the human, with the kit in `docs/usability/`.
- The code review has now covered the areas the eighth goal named. Other review passes found no defect there.
- The decisions index dropped its Status column to stay under the 800-word limit. Each ADR states its status.
- The e2e suite cannot fail one request, so UI fault paths, such as 0000131, stay covered in jsdom only.
- Each sync server process counts its limits on its own. A second process would double them (SS-R21).
- A person must watch coturn, nginx, and Caddy for new security releases, because the files pin their versions.
- No one has created a server at OVHcloud or AWS, or tested a public deployment. The tests cover no public DNS, provider firewall, or public certificate.
- No one has used a real Azure account. The tests cover neither the sign-in with a certificate nor the 30-day rule.
- The rule in Azure starts unlocked. A person must lock it after a proven copy and a proven restore.
- The certificate for Azure expires after one year, and a person must renew it.
- The live server sends no mail until a person adds SMTP settings from a mail provider to `deploy/server/.env`. Then they run `deploy/server/team-setup.sh`.
- Backlog entry `0000152-miro-smooth-ui` closed on the eighteenth goal's work (ADR-0211).
- The sticky edit menu offers **Duplicate** where the design draws a technology note. The note stays in the edit form of the **Stickies** panel.
- CI renders in software, where sticky shadows cost frame time. They draw as one mesh for stickies on screen and hide below 50% zoom (ADR-0184).
- The WebKit build in CI shows no sticky shadow, and the spec checks the shadow in Chromium and Firefox only.
- The bundle 7 agent did not check that undo from **History** removes a batch's lanes, frames, and connectors. The human checks that by eye.
- Ballots and reactions travel in the shared document. The app can hide both, but a member who reads the raw document can see them.
- The server does not enforce the hotspot hold or the vote window. They guide the page only.
- Connectors get no routing. Aligned columns keep the arrows clear.
- The phase routes, `get_phase`, `set_phase`, `pivotalLabel`, and `set_pivotal_label` stay as deprecated aliases until a later decision removes them (ADR-0198).
- A connector joins two stickies only. The human dropped arrows from a pivotal event to a frame (ADR-0199).
- The live MCP test on 2026-12-30 showed the dense agent layout on 0.48.0. The work of the twentieth goal waits for a deploy.
- No one has run `update.sh` or `rebuild.sh` on a real server. CI rehearses both on one machine with local certificates.
- `update.sh` cannot undo a release that passes its checks and fails later. The manual undo of the guide covers that.
- If an invite already created a person's account, `add-user.sh` stops with an error for that address. The person sets a password from the invitation email.
- The browser spec for invite mail and the Keycloak suite ran in CI only. The local stack had no Mailpit container.
- The cause of the empty Email field on the live realm stays unknown (0000229). The invite path no longer shows that page.
- The Share panel drops a press while its list reloads. The 0000228 browser case now waits for the list.
- A person in set-up can hold an unverified address until an Owner removes the account (S-003 of 0000229).
