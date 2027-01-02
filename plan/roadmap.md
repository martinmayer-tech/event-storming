---
title: "Roadmap"
north-star: "plan/north-star.md"
---
# Roadmap

> The agent writes this file from `plan/north-star.md` and keeps it current. The human may read it, reorder rows, or drop rows at any time. The agent reads it again before each feature pick.

## Features

Status takes `planned`, `active`, `shipped`, or `dropped`. The agent picks the first `planned` row in order.

| Order | Feature id | Title | Outcome towards the north star | Status | PR |
|-------|-----------|-------|-------------------------------|--------|----|
| 1 | 0000001-walking-skeleton | Walking skeleton | Two browsers on one canvas see the same sticky in real time through Hocuspocus and Yjs. Docker Compose and CI run end to end. | shipped | [#1](https://github.com/martinmayer-tech/event-storming/pull/1) |
| 2 | 0000002-eventstorming-stickies | EventStorming stickies | Users create, edit, move, and delete the eight EventStorming sticky types with the right colours, labels, and shapes. | shipped | [#2](https://github.com/martinmayer-tech/event-storming/pull/2) |
| 3 | 0000003-infinite-canvas | Infinite canvas and performance | Pan and zoom hold 60 fps with 2,000 elements. A MacBook GPU suite and a CI baseline suite measure it. | shipped | [#3](https://github.com/martinmayer-tech/event-storming/pull/3) |
| 4 | 0000014-ci-sync-metric | CI sync latency metric | The CI gate measures sync latency between two Node clients, so runner CPU load does not fail main. | shipped | [#4](https://github.com/martinmayer-tech/event-storming/pull/4) |
| 5 | 0000004-persistence-export | Persistence and JSON exchange | Canvases persist in PostgreSQL, survive a server restart, and export to and import from JSON. | shipped | [#5](https://github.com/martinmayer-tech/event-storming/pull/5) |
| 6 | 0000005-human-auth | Human sign-in and canvas access | Humans sign in through OpenID Connect against Keycloak. Each canvas enforces per-canvas access control. | shipped | [#6](https://github.com/martinmayer-tech/event-storming/pull/6) |
| 7 | 0000006-sync-resilience | Offline, latency, and scale | Clients edit offline and merge on reconnect. Sync meets 200 ms p95 under 50 ms delay with 20 collaborators. | shipped | [#7](https://github.com/martinmayer-tech/event-storming/pull/7) |
| 8 | 0000007-agent-api | Agent REST and WebSocket API | Agents use scoped, revocable tokens and a versioned, documented API to do every canvas action. | shipped | [#8](https://github.com/martinmayer-tech/event-storming/pull/8) |
| 9 | 0000016-offline-viewer-flake | Offline viewer test wait | The offline viewer browser test waits until the local copy holds the role and the sticky, so main runs green. | shipped | [#9](https://github.com/martinmayer-tech/event-storming/pull/9) |
| 10 | 0000008-agent-mcp | MCP server for agents | Agents reach the canvas through an MCP server built on the agent API. | shipped | [#10](https://github.com/martinmayer-tech/event-storming/pull/10) |
| 11 | 0000009-presence-history | Presence and history | A presence list and an edit history show each actor, and mark agent-authored actions. | shipped | [#11](https://github.com/martinmayer-tech/event-storming/pull/11) |
| 12 | 0000010-pain-points-tech-notes | Hotspots, phases, and tech notes | Hotspots record pain points. Technology notes attach to elements. Canvases follow EventStorming phases. | shipped | [#12](https://github.com/martinmayer-tech/event-storming/pull/12) |
| 13 | 0000011-accessibility | Accessibility | Keyboard covers every canvas action. axe-core reports zero serious or critical WCAG 2.2 AA issues. | shipped | [#13](https://github.com/martinmayer-tech/event-storming/pull/13) |
| 14 | 0000015-same-runner-frame-time-gate | Same-runner frame-time gate | The Performance gate builds `origin/main` and the PR head on one runner and gates on their frame-time ratio, so a slow runner does not fail a good build. | shipped | [#15](https://github.com/martinmayer-tech/event-storming/pull/15) |
| 15 | 0000018-bounded-history-writes | Bounded history writes | The history recorder coalesces drag merges, caps its queue per canvas, and batches the cap delete, so memory stays bounded when PostgreSQL lags. | shipped | [#16](https://github.com/martinmayer-tech/event-storming/pull/16) |
| 16 | 0000019-sticky-body-cap | Sticky body cap for escaped JSON | A sticky with full text and a full note posted as escaped JSON fits the sticky route body cap. | shipped | [#17](https://github.com/martinmayer-tech/event-storming/pull/17) |
| 17 | 0000020-long-poll-early-wake | Long poll waits the full waitMs | The `get_changes` long poll never returns before `waitMs`, so its test passes on every run. | shipped | [#18](https://github.com/martinmayer-tech/event-storming/pull/18) |
| 18 | 0000021-branch-reset-push | Branch reset push after merge | `branch-reset.mjs` resets the push branch after every merge, whether or not the merge deleted the remote branch. | shipped | [#20](https://github.com/martinmayer-tech/event-storming/pull/20) |
| 19 | 0000022-performance-gate-time | Faster Performance gate | The Performance gate keeps the same-runner comparison and takes less time per PR. | shipped | [#21](https://github.com/martinmayer-tech/event-storming/pull/21) |
| 20 | 0000023-mcp-token-renewal | MCP server token renewal | An MCP server signed in through OpenID Connect renews its token and keeps access past expiry. | shipped | [#22](https://github.com/martinmayer-tech/event-storming/pull/22) |
| 21 | 0000024-proximity-text-chat | Proximity text chat | Collaborators near each other on the canvas chat in text, and agents reach chat through the API. | shipped | [#23](https://github.com/martinmayer-tech/event-storming/pull/23) |
| 22 | 0000025-proximity-voice | Proximity voice | Collaborators near each other on the canvas talk by voice over WebRTC. | shipped | [#24](https://github.com/martinmayer-tech/event-storming/pull/24) |
| 23 | 0000026-tutorial-engine | Tutorial engine and first steps | A tutorial panel opens on a real canvas, checks each step against the canvas state, and teaches the chaotic exploration of domain events. | shipped | [#26](https://github.com/martinmayer-tech/event-storming/pull/26) |
| 24 | 0000027-tutorial-eventstorming | EventStorming session tutorial | The tutorial walks through the rest of an eventstorming.com session: timeline, hotspots, actors and systems, commands and policies, read models, aggregates, and tech notes. | shipped | [#27](https://github.com/martinmayer-tech/event-storming/pull/27) |
| 25 | 0000028-tutorial-collaboration | Collaboration tutorial | The tutorial teaches sharing a canvas, the presence list, and the edit history by doing each step. | shipped | [#28](https://github.com/martinmayer-tech/event-storming/pull/28) |
| 26 | 0000029-tutorial-proximity | Proximity chat and voice tutorial | The tutorial teaches proximity text chat and proximity voice by doing each step. | shipped | [#29](https://github.com/martinmayer-tech/event-storming/pull/29) |
| 27 | 0000030-tutorial-voice-listener | Voice step with a listener | The voice step completes only when a second person hears the learner, so the tutorial proves proximity voice works. | shipped | [#31](https://github.com/martinmayer-tech/event-storming/pull/31) |
| 28 | 0000031-tutorial-reload-events | Tutorial actions survive a reload | The actions done in the current step stay with the saved progress, so a reload never asks the learner to repeat them. | shipped | [#32](https://github.com/martinmayer-tech/event-storming/pull/32) |
| 29 | 0000032-tutorial-progress-sync | Tutorial progress across browsers | The sync server keeps each person's tutorial progress per canvas, so it follows them to any browser. | shipped | [#33](https://github.com/martinmayer-tech/event-storming/pull/33) |
| 30 | 0000033-turn-production | Production voice relay | coturn takes its secret, TLS certificate, and public address from deployment settings, so a shared deployment runs voice safely. | shipped | [#34](https://github.com/martinmayer-tech/event-storming/pull/34) |
| 31 | 0000034-mcp-start-timing-flake | MCP start test timing | The MCP start test measures the start path the 2 s criterion names, so a cold transform no longer fails CI. | shipped | [#36](https://github.com/martinmayer-tech/event-storming/pull/36) |
| 32 | 0000035-tutorial-progress-rate-limit | Tutorial progress rate limit | The progress route answers 429 past a per-person rate, so one member cannot flood the database. | shipped | [#37](https://github.com/martinmayer-tech/event-storming/pull/37) |
| 33 | 0000036-tutorial-progress-snapshot-size | Progress on large canvases | The progress record stays under the body cap on canvases of 10,000 stickies, so progress syncs on any board. | shipped | [#38](https://github.com/martinmayer-tech/event-storming/pull/38) |
| 34 | 0000037-mcp-request-timeout | MCP request timeout | Each MCP call to the sync server ends within a set time, so a stalled server never blocks an agent tool call. | shipped | [#39](https://github.com/martinmayer-tech/event-storming/pull/39) |
| 35 | 0000038-storage-error-codes | Storage error codes | History and tutorial routes log a storage error code on a database failure, so operators can diagnose a 500. | shipped | [#40](https://github.com/martinmayer-tech/event-storming/pull/40) |
| 36 | 0000039-chat-length-counter | Chat length counter | The chat field stops at 500 characters and shows the characters left, so people learn the limit before they send. | shipped | [#41](https://github.com/martinmayer-tech/event-storming/pull/41) |
| 37 | 0000040-chat-store-pruning | Chat store pruning | The chat store drops empty canvases and stale send records, so server memory stays bounded. | shipped | [#42](https://github.com/martinmayer-tech/event-storming/pull/42) |
| 38 | 0000041-undo-sticky-delete | Undo sticky delete | A person can undo their own sticky delete, so a misclick never loses a collaborator's work. | shipped | [#43](https://github.com/martinmayer-tech/event-storming/pull/43) |
| 39 | 0000042-coturn-start-argument | coturn start argument | coturn starts with no empty argument error, so its log shows only real faults. | shipped | [#44](https://github.com/martinmayer-tech/event-storming/pull/44) |
| 40 | 0000043-remote-delete-edit-focus | Edit focus after a remote delete | When another person deletes the sticky being edited, focus moves to a known place and the page says why, so a keyboard user never loses their place. | shipped | [#45](https://github.com/martinmayer-tech/event-storming/pull/45) |
| 41 | 0000044-history-load-older-reset | History load older reset | Load older works after the History panel closes during a load, so older changes stay reachable without a reload. | shipped | [#46](https://github.com/martinmayer-tech/event-storming/pull/46) |
| 42 | 0000045-share-panel-fresh-list | Share panel fresh list | The Share panel never shows a stale member list or lets an older response replace a newer one, so the owner acts on current access. | shipped | [#47](https://github.com/martinmayer-tech/event-storming/pull/47) |
| 43 | 0000046-sign-out-failure | Sign-out failure message | A failed sign-out shows a message and lets the person retry, so nobody stays on a dead canvas without knowing. | shipped | [#48](https://github.com/martinmayer-tech/event-storming/pull/48) |
| 44 | 0000047-canvas-file-round-trip | Canvas file round trip | Export works in every browser and import accepts any file that export writes, so a canvas file always round trips. | shipped | [#49](https://github.com/martinmayer-tech/event-storming/pull/49) |
| 45 | 0000048-sync-server-config-manifest | Sync server configuration in its manifest | The sync-server manifest lists every environment variable the code reads, so operators find each setting in one place. | shipped | [#50](https://github.com/martinmayer-tech/event-storming/pull/50) |
| 46 | 0000049-event-stream-expiry-test | Event stream expiry test | The expired-token stream test gives its token a margin, so it fails only when the server misbehaves. | shipped | [#51](https://github.com/martinmayer-tech/event-storming/pull/51) |
| 47 | 0000050-stopped-session-status | Stopped session status | After sign-out stops the session, the page says the canvas no longer syncs, so a failed sign-out never shows "Connected". | shipped | [#52](https://github.com/martinmayer-tech/event-storming/pull/52) |
| 48 | 0000051-chat-spec-position-race | Chat spec position race | The proximity chat spec waits until the server knows the far browser has moved, so the far browser never counts as near. | shipped | [#53](https://github.com/martinmayer-tech/event-storming/pull/53) |
| 49 | 0000052-stopped-canvas-edits | Stopped canvas edits | A stopped canvas turns off its edit controls, so nobody makes edits that can never sync. | shipped | [#54](https://github.com/martinmayer-tech/event-storming/pull/54) |
| 50 | 0000053-voice-rejoin-after-reconnect | Voice rejoin after reconnect | Voice joins again after each link reconnect and stops when the session stops, so a person in voice never talks to nobody while the panel says joined. | shipped | [#55](https://github.com/martinmayer-tech/event-storming/pull/55) |
| 51 | 0000054-panel-catch-up-after-reconnect | Chat and History catch up after reconnect | An open Chat or History panel fetches what it missed once the link returns, so no message or change goes unseen. | shipped | [#56](https://github.com/martinmayer-tech/event-storming/pull/56) |
| 52 | 0000055-agent-add-single-submit | Single submit for Add agent and Invite | Add agent and Invite run one request at a time, so a double click never issues an unseen agent token. | shipped | [#57](https://github.com/martinmayer-tech/event-storming/pull/57) |
| 53 | 0000056-import-status-announcement | Import status announcement | The canvas file status line stays in the page, so screen readers announce each import result. | shipped | [#58](https://github.com/martinmayer-tech/event-storming/pull/58) |
| 54 | 0000057-silent-renewal-retry | Silent renewal retry | A failed token renewal while online retries before the page gives up, so a short identity provider outage never hides the canvas. | shipped | [#59](https://github.com/martinmayer-tech/event-storming/pull/59) |
| 55 | 0000058-mcp-feed-renewal-retry | MCP change feed renewal retry | The MCP change feed retries a renewal after a network failure, so a short identity provider outage never ends an agent's access. | shipped | [#60](https://github.com/martinmayer-tech/event-storming/pull/60) |
| 56 | 0000059-canvas-web-coverage-counts | Canvas web coverage counts | The canvas-web coverage counts add up to the suite total, so the doc reports real coverage. | shipped | [#61](https://github.com/martinmayer-tech/event-storming/pull/61) |
| 57 | 0000060-chat-seq-reset-after-restart | Chat after a server restart | An open Chat panel notices a server chat reset and reloads, so new messages never vanish after a restart. | shipped | [#62](https://github.com/martinmayer-tech/event-storming/pull/62) |
| 58 | 0000061-sticky-id-case | Sticky id case | Sticky ids match without regard to case, so an imported upper-case id stays reachable through REST and MCP. | shipped | [#63](https://github.com/martinmayer-tech/event-storming/pull/63) |
| 59 | 0000062-undo-delete-one-step | Undo delete one step | One Ctrl+Z restores one delete and announces the sticky it restored. | shipped | [#64](https://github.com/martinmayer-tech/event-storming/pull/64) |
| 60 | 0000063-text-length-code-points | Text limits in code points | Clients count text limits in code points as the server does, so valid emoji text passes. | shipped | [#65](https://github.com/martinmayer-tech/event-storming/pull/65) |
| 61 | 0000064-far-sticky-centre | Far sticky centring | Sticky coordinates stay within the range the view can centre, so every hotspot stays reachable. | shipped | [#66](https://github.com/martinmayer-tech/event-storming/pull/66) |
| 62 | 0000065-nul-text-refused | NUL text in stored records | History records sticky text that holds a NUL character, and a progress body with one gets 400, not 500. | shipped | [#67](https://github.com/martinmayer-tech/event-storming/pull/67) |
| 63 | 0000066-far-sticky-export | Far sticky export | An export of a canvas with an older far sticky imports again in full. | shipped | [#68](https://github.com/martinmayer-tech/event-storming/pull/68) |
| 64 | 0000067-nudge-clamped-position | Nudge clamped position | A keyboard nudge announces the written position and never moves a sticky against the key. | shipped | [#69](https://github.com/martinmayer-tech/event-storming/pull/69) |
| 65 | 0000068-reinvite-keeps-streams | Re-invite keeps streams | A re-invite with the same role closes nothing, and a role change does not end an agent's change feed. | shipped | [#70](https://github.com/martinmayer-tech/event-storming/pull/70) |
| 66 | 0000069-owner-email-refresh | Owner email refresh | A member row takes the verified email, so the owner's own address returns 409. | shipped | [#71](https://github.com/martinmayer-tech/event-storming/pull/71) |
| 67 | 0000070-blank-agent-name | Blank agent name | The server refuses an agent name made only of spaces, so every panel shows one name. | shipped | [#72](https://github.com/martinmayer-tech/event-storming/pull/72) |
| 68 | 0000071-offline-diff-sync | Offline diff sync | Offline edits of any canvas size reach the server on reconnect, so the page never loops on a 1009 close. | shipped | [#73](https://github.com/martinmayer-tech/event-storming/pull/73) |
| 69 | 0000072-history-delete-merge | History delete merge | An edit after a delete gets its own history entry, so the delete entry keeps its text and time. | shipped | [#74](https://github.com/martinmayer-tech/event-storming/pull/74) |
| 70 | 0000073-share-panel-refresh | Share panel refresh | The Share panel reloads its lists after a refused change, so a stale invite or token never stays listed. | shipped | [#75](https://github.com/martinmayer-tech/event-storming/pull/75) |
| 71 | 0000074-mcp-chat-cursor | MCP chat cursor | The MCP `read_chat` tool takes its own numeric cursor as `after`. | shipped | [#76](https://github.com/martinmayer-tech/event-storming/pull/76) |
| 72 | 0000075-fractional-coordinate-save | Fractional coordinate save | The Edit form saves a sticky whose x or y holds a fraction, such as after a drag at 125% zoom. | shipped | [#77](https://github.com/martinmayer-tech/event-storming/pull/77) |
| 73 | 0000076-catch-up-token | Catch-up token | Chat and History catch up after an outage with a fresh token, so no message or entry goes missing. | shipped | [#78](https://github.com/martinmayer-tech/event-storming/pull/78) |
| 74 | 0000077-history-catch-up-upsert | History catch-up upsert | History catch-up replaces known rows with the server version, so a merged entry shows its current text. | shipped | [#79](https://github.com/martinmayer-tech/event-storming/pull/79) |
| 75 | 0000078-mcp-history-before-bound | MCP history before bound | The MCP `get_history` tool refuses a `before` above the server bound with no request. | shipped | [#80](https://github.com/martinmayer-tech/event-storming/pull/80) |
| 76 | 0000079-history-catch-up-gap | History catch-up gap | History catch-up pages back to the newest shown entry, so more than 50 changes in an outage all show. | shipped | [#81](https://github.com/martinmayer-tech/event-storming/pull/81) |
| 77 | 0000080-chat-restart-catch-up | Chat restart catch-up | The Chat catch-up detects a server restart even when the new run passes the shown sequence number. | shipped | [#82](https://github.com/martinmayer-tech/event-storming/pull/82) |
| 78 | 0000081-sticky-text-length-unit | Sticky text length unit | The MCP tools, the OpenAPI spec, and the server count sticky text and notes in the same unit. | shipped | [#83](https://github.com/martinmayer-tech/event-storming/pull/83) |
| 79 | 0000082-chat-body-cap | Chat body cap | The chat route accepts any message within 500 code points, however the JSON escapes it. | shipped | [#84](https://github.com/martinmayer-tech/event-storming/pull/84) |
| 80 | 0000083-email-lowercase-length | Email lowercase length | An email that passes the length check stays within it after lower-casing, so PostgreSQL never refuses it. | shipped | [#85](https://github.com/martinmayer-tech/event-storming/pull/85) |
| 81 | 0000084-lone-surrogate-storage | Lone surrogate storage | Tutorial progress and agent token names refuse a lone surrogate with 400, so PostgreSQL never refuses or alters them. | shipped | [#86](https://github.com/martinmayer-tech/event-storming/pull/86) |
| 82 | 0000085-view-centre-chat-limit | View centre chat limit | Every view centre the canvas allows is a valid chat and voice point. | shipped | [#87](https://github.com/martinmayer-tech/event-storming/pull/87) |
| 83 | 0000086-stream-empty-note | Stream empty note | Stream events omit an empty note, as the sticky routes and export do. | shipped | [#88](https://github.com/martinmayer-tech/event-storming/pull/88) |
| 84 | 0000087-memory-canvas-unload | Memory canvas unload | In memory mode, a canvas keeps its stickies and phase after its last client leaves, until a restart. | shipped | [#89](https://github.com/martinmayer-tech/event-storming/pull/89) |
| 85 | 0000088-export-case-variant-ids | Export case-variant ids | Every export imports again, also for a canvas that holds two sticky ids that differ only in case. | shipped | [#90](https://github.com/martinmayer-tech/event-storming/pull/90) |
| 86 | 0000089-history-merge-kind | History merge kind | A merged history entry takes the later sticky kind, as the interface contract states. | shipped | [#91](https://github.com/martinmayer-tech/event-storming/pull/91) |
| 87 | 0000090-mcp-sticky-id-schema-case | MCP sticky id schema case | The MCP tool schemas accept the upper-case sticky ids that the tools return. | shipped | [#92](https://github.com/martinmayer-tech/event-storming/pull/92) |
| 88 | 0000091-sticky-lone-surrogate | Sticky lone surrogate | Sticky routes, import, and MCP refuse a lone surrogate in text or a note, so each answer matches the stored sticky. | shipped | [#93](https://github.com/martinmayer-tech/event-storming/pull/93) |
| 89 | 0000092-progress-stickies-shape | Progress stickies shape | Tutorial progress refuses a start sticky list that holds a non-object, as the OpenAPI schema states. | shipped | [#94](https://github.com/martinmayer-tech/event-storming/pull/94) |
| 90 | 0000093-progress-length-unit | Progress length unit | Tutorial progress length limits use the unit the OpenAPI schema states. | shipped | [#95](https://github.com/martinmayer-tech/event-storming/pull/95) |
| 91 | 0000094-memory-invite-order | Memory invite order | The memory access store lists invites in the order they were sent, as PostgreSQL does. | shipped | [#96](https://github.com/martinmayer-tech/event-storming/pull/96) |
| 92 | 0000095-mcp-doc-tool-count | MCP doc tool count | The agent MCP guide states the tool count the server lists. | shipped | [#97](https://github.com/martinmayer-tech/event-storming/pull/97) |
| 93 | 0000096-export-sticky-cap | Export sticky cap | Every canvas export imports again, as the spec states, even past 10,000 stickies. | shipped | [#98](https://github.com/martinmayer-tech/event-storming/pull/98) |
| 94 | 0000097-web-display-name-code-points | Web display name code points | The canvas-web user menu cuts a name at 64 code points, as the server does. | shipped | [#99](https://github.com/martinmayer-tech/event-storming/pull/99) |
| 95 | 0000098-long-username-kept | Long username kept | A preferred username over 255 UTF-16 units still names the person, cut to 64 code points. | shipped | [#100](https://github.com/martinmayer-tech/event-storming/pull/100) |
| 96 | 0000099-main-config-check-order | Main config check order | The sync server checks its settings in the order the contract states. | shipped | [#101](https://github.com/martinmayer-tech/event-storming/pull/101) |
| 97 | 0000100-api-index-listen-host | API index listen host | The API index states the address the sync server binds. | shipped | [#102](https://github.com/martinmayer-tech/event-storming/pull/102) |
| 98 | 0000101-token-rate-limit-doc | Token rate limit doc | The agent docs state the chat rate limit per agent token. | shipped | [#103](https://github.com/martinmayer-tech/event-storming/pull/103) |
| 99 | 0000102-mcp-agent-token-expiry-doc | MCP agent token expiry doc | The MCP guide states that an agent token expires. | shipped | [#104](https://github.com/martinmayer-tech/event-storming/pull/104) |
| 100 | 0000103-progress-body-limit-doc | Progress body limit doc | The agent docs and OpenAPI state the 256 KiB tutorial progress body limit. | shipped | [#105](https://github.com/martinmayer-tech/event-storming/pull/105) |
| 101 | 0000104-web-subject-utf8-decode | Web subject UTF-8 decode | canvas-web reads a non-ASCII `sub` claim as UTF-8. | shipped | [#106](https://github.com/martinmayer-tech/event-storming/pull/106) |
| 102 | 0000105-sync-server-port-check | Sync server port check | A bad or busy `PORT` writes its own JSON failure line at start-up. | shipped | [#107](https://github.com/martinmayer-tech/event-storming/pull/107) |
| 103 | 0000106-chat-crlf-line-break | Chat CRLF line break | Chat takes a CRLF line break as a line break. | shipped | [#108](https://github.com/martinmayer-tech/event-storming/pull/108) |
| 104 | 0000107-mcp-send-chat-check | MCP send chat check | MCP `send_chat` checks text with the shared chat check, so CRLF counts once and bad text sends no request. | shipped | [#109](https://github.com/martinmayer-tech/event-storming/pull/109) |
| 105 | 0000108-email-subject-code-points | Email and subject code points | Email and subject limits count code points, as the spec and database do. | shipped | [#110](https://github.com/martinmayer-tech/event-storming/pull/110) |
| 106 | 0000109-mcp-import-doc-example | MCP import doc example | The MCP guide shows an `import_canvas` example that imports. | shipped | [#111](https://github.com/martinmayer-tech/event-storming/pull/111) |
| 107 | 0000110-mcp-read-chat-pair-check | MCP read chat pair check | MCP `read_chat` refuses `x` without `y` with the standard -32602 text. | shipped | [#112](https://github.com/martinmayer-tech/event-storming/pull/112) |
| 108 | 0000111-yjs-single-value-fields | Yjs single-value fields | The update check refuses a map field that holds more than one value, so no update hides data. | shipped | [#113](https://github.com/martinmayer-tech/event-storming/pull/113) |
| 109 | 0000112-health-other-methods | Health other methods | `/health` answers another method with 404 `not-found`, as the spec states. | shipped | [#114](https://github.com/martinmayer-tech/event-storming/pull/114) |
| 110 | 0000113-yjs-sticky-list-content | Yjs sticky list content | The update check refuses list content inside a sticky map, so no update hides data there. | shipped | [#115](https://github.com/martinmayer-tech/event-storming/pull/115) |
| 111 | 0000114-agent-name-email-refused | Agent name email refused | Token issue refuses an agent name that holds an email address, so no answer shows one. | shipped | [#116](https://github.com/martinmayer-tech/event-storming/pull/116) |
| 112 | 0000115-mcp-url-query-fragment | MCP URL query fragment | The MCP config refuses a base URL with a query or fragment, so no tool call breaks. | shipped | [#117](https://github.com/martinmayer-tech/event-storming/pull/117) |
| 113 | 0000116-chat-seq-floor-spec | Chat seq floor spec | The OpenAPI chat schemas state the sequence floor that ADR-0054 sets. | shipped | [#118](https://github.com/martinmayer-tech/event-storming/pull/118) |
| 114 | 0000117-mcp-feed-forbidden-ends-access | MCP feed forbidden ends access | A 403 refusal of the change feed ends access, so `get_changes` returns `401 access-lost`. | shipped | [#119](https://github.com/martinmayer-tech/event-storming/pull/119) |
| 115 | 0000118-presence-refused-call | Presence refused call | A canvas route call that the server refuses does not mark its caller present. | shipped | [#120](https://github.com/martinmayer-tech/event-storming/pull/120) |
| 116 | 0000119-tutorial-progress-rate-limit | Tutorial progress rate limit | The tutorial progress route limits writes per person, so one caller cannot flood the store. | dropped | - |
| 117 | 0000120-coturn-start-argument | coturn start argument | coturn starts with no "Unknown argument" error in its log. | dropped | - |
| 118 | 0000121-coturn-certificate-renewal | coturn certificate renewal | coturn picks up a renewed TLS certificate with no manual step. | shipped | [#122](https://github.com/martinmayer-tech/event-storming/pull/122) |
| 119 | 0000122-agent-mcp-start-timing | agent-mcp start timing | The `agent-mcp` start test passes in CI with a margin, or its limit matches measured times. | dropped | - |
| 120 | 0000123-playwright-browser-coverage | Playwright browser coverage | The docs state which browsers the end-to-end suite runs, and the suite covers each supported browser. | shipped | [#123](https://github.com/martinmayer-tech/event-storming/pull/123) |
| 121 | 0000126-firefox-canvas-tab-trap | Firefox keyboard test order | The keyboard test reaches each control in Firefox, which ends Tab at the last control. | shipped | [#124](https://github.com/martinmayer-tech/event-storming/pull/124) |
| 122 | 0000124-canvas-load-test | Canvas load test | A load test runs many people and agents on one canvas and reports latency and convergence. | shipped | [#125](https://github.com/martinmayer-tech/event-storming/pull/125) |
| 123 | 0000125-facilitator-usability-kit | Facilitator usability kit | A usability test plan and session script let the human run sessions with real facilitators. | shipped | [#126](https://github.com/martinmayer-tech/event-storming/pull/126) |
| 124 | 0000127-mcp-short-token-renewal | MCP short token renewal | The MCP server renews a token that lives 60 s or less at most once per half its lifetime, not on every call. | shipped | [#127](https://github.com/martinmayer-tech/event-storming/pull/127) |
| 125 | 0000128-clean-clone-baseline-install | Clean-clone baseline install | The clean-clone baseline installs dependencies before it runs the suite. | shipped | [#129](https://github.com/martinmayer-tech/event-storming/pull/129) |
| 126 | 0000129-backlog-id-counter-check | Backlog id counter check | The id counter never falls at or below an id in use, so a reserve never returns a spent id. | shipped | [#130](https://github.com/martinmayer-tech/event-storming/pull/130) |
| 127 | 0000130-events-stop-late-upgrade | Events stop with a late upgrade | An event stream admitted while the server stops is refused, and the stop ends. | shipped | [#131](https://github.com/martinmayer-tech/event-storming/pull/131) |
| 128 | 0000131-history-catch-up-after-failure | History catch-up after a failed load | A catch-up after a failed first load clears the alert and shows Load older. | shipped | [#132](https://github.com/martinmayer-tech/event-storming/pull/132) |
| 129 | 0000132-mcp-chat-trimmed-text | MCP chat trimmed text | `send_chat` posts the trimmed text, so padded input the schema accepts stays under the body cap. | shipped | [#133](https://github.com/martinmayer-tech/event-storming/pull/133) |
| 130 | 0000133-rest-access-recheck | REST access recheck | A REST write lands only if the caller still has access after the body arrives. | shipped | [#136](https://github.com/martinmayer-tech/event-storming/pull/136) |
| 131 | 0000134-awareness-message-limits | Awareness message limits | The server relays only the small heartbeat state, at a limited rate per connection. | shipped | [#137](https://github.com/martinmayer-tech/event-storming/pull/137) |
| 132 | 0000135-signed-in-user-limits | Signed-in user limits | Caps on canvas size, canvases per owner, and REST calls keep one caller from slowing every canvas. | shipped | [#138](https://github.com/martinmayer-tech/event-storming/pull/138) |
| 133 | 0000136-production-compose-split | Production Compose split | The production Compose path starts no development identity provider and has no default passwords. | shipped | [#139](https://github.com/martinmayer-tech/event-storming/pull/139) |
| 134 | 0000137-coturn-upgrade | coturn upgrade | Voice relays on a supported coturn release with full peer blocks and quotas. | shipped | [#140](https://github.com/martinmayer-tech/event-storming/pull/140) |
| 135 | 0000138-nginx-upgrade | nginx upgrade | The web image runs on a supported nginx release. | shipped | [#141](https://github.com/martinmayer-tech/event-storming/pull/141) |
| 136 | 0000139-web-security-headers | Web security headers | The web page sends a Content Security Policy and framing, sniffing, and referrer rules. | shipped | [#142](https://github.com/martinmayer-tech/event-storming/pull/142) |
| 137 | 0000140-mcp-token-endpoint-check | MCP token endpoint check | The MCP server sends its refresh token only over HTTPS or to loopback. | shipped | [#143](https://github.com/martinmayer-tech/event-storming/pull/143) |
| 138 | 0000141-event-stream-url-token | Event stream URL token | The event stream no longer needs a long-lived token in its URL. | shipped | [#144](https://github.com/martinmayer-tech/event-storming/pull/144) |
| 139 | 0000142-oversized-body-answer | Answer to an oversized upload | A client that sends a body over the cap always gets the 400 answer, so the import test passes on macOS too. | shipped | [#148](https://github.com/martinmayer-tech/event-storming/pull/148) |
| 140 | 0000143-database-test-stability | Stable database and order tests | The sync server suite passes on a busy machine, so a failure means a real fault. | shipped | [#149](https://github.com/martinmayer-tech/event-storming/pull/149) |
| 141 | 0000144-live-edit-rate-limit | Live edit rate limit | One signed-in caller cannot slow every canvas with live edits, and no edit gets lost. | shipped | [#150](https://github.com/martinmayer-tech/event-storming/pull/150) |
| 142 | 0000145-security-policy | Security policy and private reports | A person who finds a weakness can report it in private, and the project files an unfixed weakness outside the public repository. | shipped | [#151](https://github.com/martinmayer-tech/event-storming/pull/151) |
| 143 | 0000146-claude-attribution-settings | Claude Code attribution settings | Claude Code adds no attribution line or session link in this repository, so the commit checks and the tool agree. | shipped | [#152](https://github.com/martinmayer-tech/event-storming/pull/152) |
| 144 | 0000147-production-rehearsal | Production rehearsal with a voice call | One command runs the production stack with TLS and proves a relayed voice call between two real browsers. | shipped | [#154](https://github.com/martinmayer-tech/event-storming/pull/154) |
| 145 | 0000148-server-deployment | Deployment files for one server | Anyone with a Linux server and a domain can run the app for remote people, with TLS, sign-in, and backups. | shipped | [#157](https://github.com/martinmayer-tech/event-storming/pull/157) |
| 146 | 0000149-aws-terraform | Terraform for an AWS server | One command creates the server on AWS with the right firewall, and one command removes it. | shipped | [#158](https://github.com/martinmayer-tech/event-storming/pull/158) |
| 147 | 0000150-azure-backup | Encrypted backups in Azure Storage | Each backup reaches Azure encrypted, nobody can change it for 30 days, and a monitor tells a person when the app or its backups stop. | shipped | [#160](https://github.com/martinmayer-tech/event-storming/pull/160) |
| 148 | 0000151-ovhcloud-server | Files for an OVHcloud server | Terraform orders the server in the UK, and one script makes it safe and ready for the app. | shipped | [#161](https://github.com/martinmayer-tech/event-storming/pull/161) |
| 149 | 0000153-team-roles | Team roles and the team API | Owners and Admins manage people in Keycloak through the sync server. Removal disables the account and hands the boards to an inheritor. | shipped | [#166](https://github.com/martinmayer-tech/event-storming/pull/166) |
| 150 | 0000154-editor-invites | Editors invite people | People with edit access invite others to a board as editor or viewer. | shipped | [#167](https://github.com/martinmayer-tech/event-storming/pull/167) |
| 151 | 0000155-admin-centre | The admin centre page | Owners and Admins add, update, remove, and restore people from a page in the app. | shipped | [#168](https://github.com/martinmayer-tech/event-storming/pull/168) |
| 152 | 0000156-team-mail | Team mail and server set-up | Keycloak sends the set-password email through Mailpit locally and through SMTP on the server. One script turns on the team features on an existing server. | shipped | [#169](https://github.com/martinmayer-tech/event-storming/pull/169) |
| 153 | 0000157-team-page-wording | Team page wording | The team page calls the set-up email an invitation, and no text on it names Keycloak. | shipped | [#172](https://github.com/martinmayer-tech/event-storming/pull/172) |
| 154 | 0000158-invitation-email | Invitation email | A new person gets an invitation to join EventStorming, and a changed address gets a request to confirm it. Neither email reads like an account warning. | shipped | [#173](https://github.com/martinmayer-tech/event-storming/pull/173) |
| 155 | 0000159-team-rules | Team rules | A person manages only lower roles. Only a confirmed Owner or Admin inherits boards, nobody asks about boards a person doesn't have, and removal deletes the account. | shipped | [#175](https://github.com/martinmayer-tech/event-storming/pull/175) |
| 156 | 0000160-support-requests | Support requests | An Owner asks support, with reasons, to remove another Owner or change their role. The app saves the request, emails support, and a server script approves or declines it. | shipped | [#176](https://github.com/martinmayer-tech/event-storming/pull/176) |
| 157 | 0000161-owner-email-change | Owner email change | When an Owner changes another Owner's email, the old address can block the change for 3 days before it applies. | shipped | [#177](https://github.com/martinmayer-tech/event-storming/pull/177) |
| 158 | 0000162-right-drag-pan-and-aggregate | Right-drag pan and aggregate octagon | A person pans the board with a right or middle drag, anywhere on the board. The aggregate becomes a teal octagon, unlike the actor. | shipped | [#179](https://github.com/martinmayer-tech/event-storming/pull/179) |
| 159 | 0000163-design-tokens | Design tokens and restyled pages | Shared tokens, self-hosted fonts, and base controls ship. The team page, block-email page, and user menu follow the design. | shipped | [#182](https://github.com/martinmayer-tech/event-storming/pull/182) |
| 160 | 0000164-sign-in-theme | Sign-in theme | The sign-in pages match the app, and no page names Keycloak. | shipped | [#184](https://github.com/martinmayer-tech/event-storming/pull/184) |
| 161 | 0000165-canvas-home | Canvas names and home page | Each canvas has a name, and a home page lists the canvases a person can open and creates another. | shipped | [#186](https://github.com/martinmayer-tech/event-storming/pull/186) |
| 162 | 0000166-account-page | Your account page | A person sees their account and changes their name, email, and password from a page in the app. | shipped | [#188](https://github.com/martinmayer-tech/event-storming/pull/188) |
| 163 | 0000167-board-chrome | Board chrome | The board fills the window, with a floating top bar, tool rail, panel dock, zoom control, side panels, share dialog, and empty board. | shipped | [#190](https://github.com/martinmayer-tech/event-storming/pull/190) |
| 164 | 0000168-edit-in-place | Edit stickies in place | People type on the sticky itself, use its edit menu, create the next sticky with Tab or Enter, and see sticky shadows. | shipped | [#192](https://github.com/martinmayer-tech/event-storming/pull/192) |
| 165 | 0000169-icon-buttons | Icon buttons and click-to-edit titles | Routine actions show as icon buttons with tooltips, and people with edit rights click a title to rename it in place. | shipped | [#194](https://github.com/martinmayer-tech/event-storming/pull/194) |
| 166 | 0000170-smooth-board | Smooth and responsive board | The board stays smooth while people pan, zoom, and edit together. Effects and per-sticky drawing exist only for stickies on screen, and the perf gate measures main-thread cost. | shipped | [#198](https://github.com/martinmayer-tech/event-storming/pull/198) |
| 167 | 0000171-book-notation | Book notation | Hotspots turn purple. Opportunity and value stickies join Big Picture, and the pain points panel lists problems and opportunities together. | shipped | [#200](https://github.com/martinmayer-tech/event-storming/pull/200) |
| 168 | 0000172-multi-select | Select many stickies | A person selects many stickies with a box or Shift and moves, deletes, duplicates, or changes their kind as a group, with undo. | shipped | [#202](https://github.com/martinmayer-tech/event-storming/pull/202) |
| 169 | 0000173-pivotal-events | Pivotal events | A person marks a domain event as pivotal. It grows, a named line crosses the board, and a panel lists the pivotal events. | shipped | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) |
| 170 | 0000174-lanes-labels-frames | Swimlanes, labels, and frames | Named swimlanes, free labels, and frames give the timeline structure. A frame moves its contents, and all three sync, export, and reach agents. | shipped | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) |
| 171 | 0000175-arrow-voting | Arrow voting | A facilitator runs a vote on hotspots and opportunities. Votes stay hidden until the reveal, then the board ranks the results. | shipped | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) |
| 172 | 0000176-book-tutorial | Tutorial follows the book | The tutorial starts from seeded milestones and runs through pivotal events, the walk-through, problems and opportunities, the vote, and the wrap-up checks. | shipped | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) |
| 173 | 0000177-facilitator-controls | Facilitator controls | A facilitator runs a shared timer, a strip of the workshop steps, and a follow-me view, and can hold hotspots back until the problems step. | shipped | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) |
| 174 | 0000178-board-templates | Board templates | A new board can start from a template with seeded milestones and frames, so a group doesn't start from a blank board. | shipped | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) |
| 175 | 0000179-walkthrough-progress | Walk-through progress | The walk-through ticks off each event the group checks. Hotspots show as open or resolved, with a count of the open ones. | shipped | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) |
| 176 | 0000180-authors-and-pins | Author colours and interest pins | Each person has a colour on the stickies they write, and people pin their avatar to the items they care about. | shipped | [#206](https://github.com/martinmayer-tech/event-storming/pull/206) |
| 177 | 0000181-glossary-and-wrap-up | Glossary, rephrase flag, and wrap-up | Glossary stickies hold definitions, a rephrase flag marks a sticky to reword, and a wrap-up checklist closes the workshop. | shipped | [#209](https://github.com/martinmayer-tech/event-storming/pull/209) |
| 178 | 0000182-connectors | Connectors | People draw arrows between stickies. The arrows follow the stickies, sync, export, and reach agents. | shipped | [#204](https://github.com/martinmayer-tech/event-storming/pull/204) |
| 179 | 0000183-mcp-board-building | MCP board-building tools | An LLM adds many stickies at once in timeline order and builds lanes, frames, pivotal events, and opportunities through the MCP server. | shipped | [#211](https://github.com/martinmayer-tech/event-storming/pull/211) |
| 180 | 0000184-mcp-facilitation-prompts | MCP facilitation prompts | The MCP server offers prompts and resources for each workshop step, so an LLM session helps fill a board and a person reviews what it adds. | shipped | [#211](https://github.com/martinmayer-tech/event-storming/pull/211) |
| 181 | 0000185-agent-batch-polish | Agent batch polish | Agent stickies carry a badge, pending batches show a dashed outline, Show fits the whole batch, the Share panel lists team tokens, and a revoked token cannot leave an empty board. | shipped | [#213](https://github.com/martinmayer-tech/event-storming/pull/213) |
| 182 | 0000186-mcp-web-address | MCP web address | A person points the MCP server at the web address of the app, with or without https, and the server finds the sync server itself. | shipped | [#215](https://github.com/martinmayer-tech/event-storming/pull/215) |
| 183 | 0000191-mcp-feedback-fixes | MCP feedback fixes | An agent builds a tidy board with lanes, connectors, and pivotal phases in one batch, and its changes land without a review bar. People see author names, and tokens end after a chosen time. | shipped | [#217](https://github.com/martinmayer-tech/event-storming/pull/217) |
| 184 | 0000193-pivotal-events-and-formats | Pivotal events and formats | Big Picture, Process Modelling, and Software Design read as workshop formats. A pivotal event shows its own text in a visible Pivotal events lane, and phases are the unnamed spans between pivotal events. | shipped | [#220](https://github.com/martinmayer-tech/event-storming/pull/220) |
| 185 | 0000199-pivotal-boundaries | Pivotal boundaries | Each pivotal event draws a dashed dark grey boundary line through every swimlane, in place of the book's tape. The header strip goes. | shipped | [#223](https://github.com/martinmayer-tech/event-storming/pull/223) |
| 186 | 0000200-dense-layout | Dense layout | Agent batches place stickies close together along the timeline, with small seeded offsets and slight overlaps, as on a real wall. Tidy up keeps a tight grid with no overlap. | shipped | [#225](https://github.com/martinmayer-tech/event-storming/pull/225) |
| 187 | 0000192-mcp-bundle-7-gaps | MCP gaps from bundle 7 | An agent's batch keeps each sticky's link to its event, puts glossary stickies below the flow, gives a new pivotal event a free column, and a tidy lands as one batch that a person can undo. | shipped | [#227](https://github.com/martinmayer-tech/event-storming/pull/227) |
| 188 | 0000194-export-images | Export a board as an image | A person exports a board, a frame, a selection, or the view as a PNG or SVG picture that looks as the app draws it. | shipped | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) |
| 189 | 0000197-board-images-for-agents | Board images for agents | An agent fetches the same board picture through the API and the MCP server, so it sees what people see. | shipped | [#229](https://github.com/martinmayer-tech/event-storming/pull/229) |
| 190 | 0000202-pivotal-event-columns | Pivotal event columns | An agent batch and Tidy up stack a pivotal event's own stickies in its column, so each hotspot lines up with its pivotal event. | shipped | [#232](https://github.com/martinmayer-tech/event-storming/pull/232) |
| 191 | 0000203-sticky-look-fixes | Sticky look fixes | On a hotspot or opportunity, the author's name turns with the diamond. An agent's sticky reads "Agent: " and the token name, with no spark, and the aggregate is a pale teal. | shipped | [#234](https://github.com/martinmayer-tech/event-storming/pull/234) |
| 192 | 0000204-emoji-reactions | Emoji reactions on stickies | People react to a sticky with an emoji, as in Miro. Pills with counts sit along its bottom edge and turn with a diamond, in the app and in board images. | shipped | [#236](https://github.com/martinmayer-tech/event-storming/pull/236) |
| 193 | 0000205-formats-that-guide | Workshop formats that guide the work | Each workshop format guides people and agents with its own steps, grammar legend, and hints, and the board moves from Big Picture to Process Modelling to Software Design by a person's choice. | shipped | [#238](https://github.com/martinmayer-tech/event-storming/pull/238) |
| 194 | 0000195-export-pdf-poster | Print a board as a PDF poster | A person prints the board as a PDF that tiles a long timeline across pages or fits it on one poster sheet, with a legend. | shipped | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) |
| 195 | 0000196-export-wrap-up-report | Wrap-up report | A team exports the timeline, pivotal events, hotspots, opportunities, and vote results as Markdown and CSV. | shipped | [#240](https://github.com/martinmayer-tech/event-storming/pull/240) |
| 196 | 0000206-live-cursors-and-locks | Live cursors, edit outlines, and sticky locks | People see each other's cursors move smoothly, see an outline in a person's colour on the sticky they edit or drag, and can't change a sticky someone else holds. Agents get a refusal that names the holder. | shipped | [#242](https://github.com/martinmayer-tech/event-storming/pull/242) |
| 197 | 0000198-export-snapshots | Board snapshots | A team saves the board as it stood at a workshop step, exports that snapshot, and compares two snapshots. | shipped | [#244](https://github.com/martinmayer-tech/event-storming/pull/244) |
| 198 | 0000152-miro-smooth-ui | A canvas UI as smooth as Miro | The board feels as smooth as Miro, and the backlog entry closes with the evidence. | shipped | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) |
| 199 | 0000201-agent-token-renewal | Agent token status and renewal | People see the status and expiry date of every board and team token. They regenerate an expired token, and revoke or rotate an active one. | shipped | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) |
| 200 | 0000207-proximity-voice-and-chat | Voice and chat through the proximity service | People talk and chat with those near them on the board through the proximity service, and agents keep their chat routes. The old browser-to-browser voice and the server's chat store go. | shipped | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) |
| 201 | 0000208-backup-restore-drill | Daily backups you can trust | Each daily backup restores into a scratch database and passes its checks, or the heartbeat stops. A restore can't be undone by an open tab. | shipped | [#246](https://github.com/martinmayer-tech/event-storming/pull/246) |
| 202 | 0000209-proximity-realm-and-ci-limits | Proximity realm and CI time limits | The server realm and a repeatable script give the backend its own proximity client and secret. CI jobs stop at a time limit, and CI keeps the proximity image in its cache. | shipped | [#249](https://github.com/martinmayer-tech/event-storming/pull/249) |
| 203 | 0000210-quiet-compose-and-cache-warm-up | Quiet updates and one proximity build per CI run | An update from an older settings file runs with no Compose warning about missing settings, and never leaves a container on the old network. A CI run with no cached proximity image builds it once, not once per job. | shipped | [#252](https://github.com/martinmayer-tech/event-storming/pull/252) |
| 204 | 0000211-rename-agent-tokens | Rename agent tokens | An owner renames a board token or a team token, and the new name shows on stickies, presence, chat, the report, and board images. A long agent name stays inside every sticky, with the full name in a tooltip and the Stickies list. | shipped | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) |
| 205 | 0000212-unavailable-panels | Chat and Voice panels without the proximity service | No side panel slides under the top bar. While the proximity service is missing, Chat says what Voice says and turns off its message box. | shipped | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) |
| 206 | 0000213-show-version | Show the product version | Every board page and the home page show the product version and commit. The sync server answers them at a public route, and agents read them in the board summary. | shipped | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) |
| 207 | 0000214-direct-and-group-chat | Direct and group chat and voice | People chat with one person or a fixed group of a board, as well as with the people nearby. Messages wait for people who are offline, and each conversation has its own private voice. | shipped | [#254](https://github.com/martinmayer-tech/event-storming/pull/254) |
| 208 | 0000215-group-spec-load-race | A steady direct and group chat spec | The group step of the direct and group chat spec waits for the groups to load and for each save, so it passes on every try in CI. | shipped | [#257](https://github.com/martinmayer-tech/event-storming/pull/257) |
| 209 | 0000216-snapshot-compare-defaults | Snapshot compare choices on the first paint | The snapshots list shows the two newest snapshots as its compare choices from the first paint, and its unit test passes on every try. | shipped | [#259](https://github.com/martinmayer-tech/event-storming/pull/259) |
| 210 | 0000217-browser-install-cache | A browser install that survives a slow package mirror | CI installs the Playwright browsers and their system packages from its cache. A second try waits for the package lock instead of failing on it. | shipped | [#261](https://github.com/martinmayer-tech/event-storming/pull/261) |
| 211 | 0000218-joint-install-ci | A CI job for the joint install with the proximity service | CI installs the app's server files with the proximity service's files at the pin, as both guides say. A change on either side that breaks the joint install fails CI. | shipped | [#264](https://github.com/martinmayer-tech/event-storming/pull/264) |
| 212 | 0000219-voice-icons | Voice icons on the board | Each person in nearby voice shows as an icon with their first name. The icon is their voice position for voice and nearby chat, and everyone sees it move. | shipped | [#266](https://github.com/martinmayer-tech/event-storming/pull/266) |
| 213 | 0000220-proximity-pin-0-90 | The proximity pin moves to 0.90.0 | The voice icons light from the speaking list and its levels, and people turn their icon. The live proximity service updates on its own schedule, and the guide checks its contract. | shipped | [#268](https://github.com/martinmayer-tech/event-storming/pull/268) |
| 214 | 0000221-microphone-indicator | A microphone indicator beside Share | While in voice, a microphone badge beside Share shows that people can hear you. A ring follows your level, and a select mutes or unmutes. | shipped | [#268](https://github.com/martinmayer-tech/event-storming/pull/268) |
| 215 | 0000222-voice-join-sounds | Join and leave sounds of voice | A soft chime plays when someone joins or leaves the voice you are in, with a polite message and a switch in the Voice panel. | shipped | [#268](https://github.com/martinmayer-tech/event-storming/pull/268) |
| 216 | 0000223-secret-scanning | Secret scanning with gitleaks | gitleaks scans every commit in CI, and Git hooks scan before each commit and push, so secrets never leave the computer. | shipped | [#270](https://github.com/martinmayer-tech/event-storming/pull/270) |
| 217 | 0000224-north-star-update | Update the RAVINTIO North Star pack | The pack moves to upstream d2ee79b, product 0.53.0, and keeps the two local edits that upstream lacks. | shipped | [#272](https://github.com/martinmayer-tech/event-storming/pull/272) |
| 218 | 0000225-hooks-both-sets | Both sets of Git hooks run | The secret scan and the pack hooks both run on each commit and push, and a later setup run keeps them. | shipped | [#275](https://github.com/martinmayer-tech/event-storming/pull/275) |
| 219 | 0000226-sre-safe-ops | Safe updates, fast rebuilds, and hourly backups | An update checks the new version and rolls back to the old one on a failure. A new server rebuilds from the settings file and the newest backup within a time target, and a CI rehearsal times it. Backups run every hour. | shipped | [#277](https://github.com/martinmayer-tech/event-storming/pull/277) |
| 220 | 0000227-dns-cname-guide | The guides give the real DNS records | The server guide asks for one A record with a 300-second TTL and five CNAME records, and a rebuild changes only the A record. | shipped | [#279](https://github.com/martinmayer-tech/event-storming/pull/279) |
| 221 | 0000228-board-invite-email | A board invite sends an email | An invite from the Share panel or the agent API emails the person. A person with no account gets one, with a link to set a password that opens the board. The panel says whether the email went out and can send it again. | shipped | [#281](https://github.com/martinmayer-tech/event-storming/pull/281) |
| 222 | 0000229-invite-username | An invited person picks a username | The set-password page from an invite email shows the account email filled in. The invited person picks their own unique username there, with a clear message when it is taken, and still signs in with their email. | shipped | [#283](https://github.com/martinmayer-tech/event-storming/pull/283) |
| 223 | 0000230-touch-pan | Two fingers move and zoom the board on a phone | On a touch screen, two fingers pan the board by their midpoint and pinch to zoom about it. One finger keeps a marquee for an editor and a pan for a viewer. | shipped | [#285](https://github.com/martinmayer-tech/event-storming/pull/285) |
| 224 | 0000231-touch-cursor-centre | A touch device shares the centre of its view | On a phone or tablet, others see your cursor at the centre of your view, and never at the point you touch. | shipped | [#287](https://github.com/martinmayer-tech/event-storming/pull/287) |
| 225 | 0000232-one-name-per-person | One name per person across the board | The username is the name people see in the people list, voice icons, chat, history, and mentions. The first and last name show on the Team page and in a tooltip. | shipped | [#287](https://github.com/martinmayer-tech/event-storming/pull/287) |
| 226 | 0000233-board-items-model | A general item model for the board | Shapes, drawings, images, and text live in one synced item model beside the stickies, with undo, locks, export, and agent routes, so later features build on it. | shipped | [#288](https://github.com/martinmayer-tech/event-storming/pull/288) |
| 227 | 0000234-shape-library | A shape library with text inside | People and agents place rectangles, rounded boxes, circles, diamonds, triangles, and arrows in any colour, and type text inside each shape. | shipped | [#288](https://github.com/martinmayer-tech/event-storming/pull/288) |
| 228 | 0000235-pen-highlighter-eraser | A pen, a highlighter, and an eraser | People draw freehand with a pen or a see-through highlighter, with a finger or a stylus on a phone, and rub strokes out with an eraser. | shipped | [#288](https://github.com/martinmayer-tech/event-storming/pull/288) |
| 229 | 0000236-text-and-plain-stickies | Free text and plain stickies | People place free text anywhere and plain stickies in any colour, so a retro or a brainstorm needs no EventStorming kind. | shipped | [#288](https://github.com/martinmayer-tech/event-storming/pull/288) |
| 230 | 0000237-connector-styles | Connectors with elbows, curves, and labels | A connector joins any two items as a straight, elbow, or curved line, with a chosen arrowhead and a label on the line. | shipped | [#289](https://github.com/martinmayer-tech/event-storming/pull/289) |
| 231 | 0000238-connector-routing | Connectors that route around items | An elbow connector finds a path around the items between its ends, and finds it again when an item moves. | shipped | [#289](https://github.com/martinmayer-tech/event-storming/pull/289) |
| 232 | 0000239-snapping-and-guides | Snapping and alignment guides | A dragged item snaps to the grid and to the edges and centres of the items near it, with guide lines that show the match. | shipped | [#289](https://github.com/martinmayer-tech/event-storming/pull/289) |
| 233 | 0000240-align-distribute-tidy | Align, distribute, and tidy any selection | A person aligns a selection of any items to an edge or a centre, spreads them evenly, or tidies them into a grid. | shipped | [#289](https://github.com/martinmayer-tech/event-storming/pull/289) |
| 234 | 0000241-minimap-and-zoom-to-fit | A minimap and zoom to fit | A minimap shows the whole board and the view, and a person jumps by a click on it. Zoom to fit shows the whole board or the selection. | shipped | [#290](https://github.com/martinmayer-tech/event-storming/pull/290) |
| 235 | 0000242-mind-map | Mind maps with auto-layout | A person grows a mind map from a central topic with a key press per branch, and the board lays the branches out as they grow. | shipped | [#290](https://github.com/martinmayer-tech/event-storming/pull/290) |
| 236 | 0000243-board-search | Search across the board | A person finds any text on stickies, shapes, text, and comments, and steps through the matches on the board. | shipped | [#290](https://github.com/martinmayer-tech/event-storming/pull/290) |
| 237 | 0000244-tags | Tags on items | People tag items, filter the board by a tag, and agents read and set tags through the MCP server. | shipped | [#290](https://github.com/martinmayer-tech/event-storming/pull/290) |
| 238 | 0000245-rich-text | Rich text with bold, lists, and links | Text in stickies, shapes, and free text takes bold, italic, lists, and links, and keeps them in sync and in exports. | active | - |
| 239 | 0000246-images-and-files | Pasted images and files | A person pastes or drops an image or a file onto the board. The server stores it, and everyone sees the image or a file card to open. | active | - |
| 240 | 0000247-link-previews | Link previews | A pasted web address turns into a card with the page title, a short description, and an image, fetched safely by the server. | active | - |
| 241 | 0000248-tables | Tables | A person places a table, adds rows and columns, and types in its cells, and agents fill it through the MCP server. | active | - |
| 242 | 0000249-paste-lines-to-stickies | A text paste turns lines into stickies | Pasting several lines of text places one sticky per line in a tidy grid, ready to cluster. | active | - |
| 243 | 0000250-comment-threads | Comment threads | People pin a comment thread to an item or a spot, reply, and resolve it. Resolved threads hide, and agents read and answer threads. | planned | - |
| 244 | 0000251-mentions-and-notifications | Mentions and notifications | An @username in a comment or chat notifies that person in the app and by email, and a notification list opens the item. | planned | - |
| 245 | 0000252-cursor-chat | Cursor chat | A person types a short message that floats beside their cursor for everyone nearby to read, then fades. | planned | - |
| 246 | 0000253-stamps-and-summon | Stamps and "bring everyone to me" | People drop stamps such as a tick, a star, or +1 on items, and a facilitator brings every view to their own. | planned | - |
| 247 | 0000254-private-mode | Private mode | A facilitator turns on private mode, so each person's new stickies stay hidden from others until the reveal. | planned | - |
| 248 | 0000255-public-view-link | A view-only public link | An owner shares a link that opens the board to view with no account, and revokes it at any time. | planned | - |
| 249 | 0000256-present-frames | Present frames as slides | A person presents the frames in order as slides, and everyone who follows sees the same slide. | planned | - |
| 250 | 0000257-template-gallery | A template gallery | A new board or a frame starts from a gallery of templates: retro, mind map, kanban, journey map, lean canvas, and the EventStorming formats. | planned | - |
| 251 | 0000258-svg-export-all-items | SVG and image export of every item | SVG, PNG, and PDF exports draw shapes, drawings, text, images, tables, and comments as the app does. | planned | - |
| 252 | 0000259-csv-export | CSV export of items | A person exports the board or a selection as CSV, one row per item with its kind, text, tags, author, and place. | planned | - |
| 253 | 0000260-csv-import | CSV import to stickies | A person imports a CSV file, picks the text and colour columns, and gets one sticky per row in a grid. | planned | - |
| 254 | 0000261-copy-between-boards | Copy and paste between boards | A person copies items on one board and pastes them on another, with their text, colours, links, and connectors kept. | planned | - |
| 255 | 0000262-ai-cluster | AI clusters stickies by theme | An agent groups stickies by theme through the MCP server and the agent API, places each group in a named frame, and a person can undo it. | planned | - |
| 256 | 0000263-ai-summary | AI summarises a board | An agent reads the board through one route and writes a summary as a text item, with the themes, decisions, and open questions. | planned | - |
| 257 | 0000264-ai-notes-to-stickies | AI turns notes into stickies | An agent turns pasted meeting notes into stickies of the right kind, placed as one batch that a person reviews. | planned | - |
| 258 | 0000265-phone-and-browser-sweep | Every new feature on a phone and in every browser | End-to-end specs run each feature of this goal on a phone viewport, in Chromium, Firefox, and WebKit, and fix what breaks. | planned | - |
| 259 | 0000266-miro-figjam-gap-check | A feature check against Miro and FigJam | The agent compares the board with the Miro and FigJam feature lists, records the result, and files a backlog entry for each gap left. | planned | - |

## Change log

One line per change to the table after the first commit: `{ISO-8601 time}: {change} ({reason})`.

- 2026-12-09T01:39:20Z: roadmap written from the north star.
- 2026-12-09T01:39:47Z: 0000001-walking-skeleton set to active (first planned row).
- 2026-12-09T02:47:52Z: 0000001-walking-skeleton set to shipped (PR 1 squashed into main).
- 2026-12-09T02:48:01Z: 0000002-eventstorming-stickies set to active (first planned row).
- 2026-12-09T03:19:31Z: 0000002-eventstorming-stickies set to shipped (PR 2 squashed into main).
- 2026-12-09T03:19:47Z: 0000003-infinite-canvas set to active (first planned row).
- 2026-12-09T04:44:53Z: 0000003-infinite-canvas set to shipped (PR 3 squashed into main).
- 2026-12-09T04:47:13Z: 0000014-ci-sync-metric added as planned at order 4 (the Performance gate fails on main after PR 3).
- 2026-12-09T04:47:15Z: 0000014-ci-sync-metric set to active (first planned row).
- 2026-12-09T05:10:58Z: 0000014-ci-sync-metric set to shipped (PR 4 squashed into main).
- 2026-12-09T05:11:10Z: 0000004-persistence-export set to active (first planned row).
- 2026-12-09T05:48:51Z: 0000004-persistence-export set to shipped (PR 5 squashed into main).
- 2026-12-09T05:49:18Z: 0000005-human-auth set to active (first planned row).
- 2026-12-09T21:31:00Z: 0000005-human-auth set to shipped (PR 6 squashed into main).
- 2026-12-09T21:31:10Z: 0000006-sync-resilience set to active (first planned row).
- 2026-12-09T23:07:03Z: 0000006-sync-resilience set to shipped (PR 7 squashed into main).
- 2026-12-10T02:14:15Z: 0000007-agent-api set to active (first planned row).
- 2026-12-10T04:02:07Z: 0000007-agent-api set to shipped (PR 8 squashed into main).
- 2026-12-10T04:03:03Z: 0000016-offline-viewer-flake added as planned at order 9 (End-to-end tests fail on main after PR 8).
- 2026-12-10T04:03:09Z: 0000016-offline-viewer-flake set to active (first planned row).
- 2026-12-10T04:21:47Z: 0000016-offline-viewer-flake set to shipped (PR 9 squashed into main).
- 2026-12-10T04:21:56Z: 0000008-agent-mcp set to active (first planned row).
- 2026-12-10T05:23:13Z: 0000008-agent-mcp set to shipped (PR 10 squashed into main).
- 2026-12-10T05:23:24Z: 0000009-presence-history set to active (first planned row).
- 2026-12-10T18:05:40Z: 0000009-presence-history set to shipped (PR 11 squashed into main).
- 2026-12-10T18:05:50Z: 0000010-pain-points-tech-notes set to active (first planned row).
- 2026-12-10T19:14:49Z: 0000010-pain-points-tech-notes set to shipped (PR 12 squashed into main).
- 2026-12-10T19:15:17Z: 0000011-accessibility set to active (first planned row).
- 2026-12-10T20:15:07Z: 0000011-accessibility set to shipped (PR 13 squashed into main).
- 2026-12-10T21:43:49Z: 0000015, 0000018, and 0000019 added as planned at orders 14 to 16 (the human extended the north star to the open backlog).
- 2026-12-10T21:43:52Z: 0000015-same-runner-frame-time-gate set to active (first planned row).
- 2026-12-10T22:14:25Z: 0000015-same-runner-frame-time-gate set to shipped (PR 15 squashed into main).
- 2026-12-10T22:14:30Z: 0000018-bounded-history-writes set to active (first planned row).
- 2026-12-10T22:25:05Z: 0000020-long-poll-early-wake added as planned at order 17 (backlog entry filed in 0000018 P2. The goal clears the full open backlog).
- 2026-12-10T22:38:09Z: 0000018-bounded-history-writes set to shipped (PR 16 squashed into main).
- 2026-12-10T22:38:27Z: 0000019-sticky-body-cap set to active (first planned row).
- 2026-12-10T23:00:51Z: 0000019-sticky-body-cap set to shipped (PR 17 squashed into main).
- 2026-12-10T23:00:55Z: 0000020-long-poll-early-wake set to active (first planned row).
- 2026-12-10T23:17:51Z: 0000020-long-poll-early-wake set to shipped (PR 18 squashed into main).
- 2026-12-11T00:12:03Z: 0000021 to 0000025 added as planned at orders 18 to 22 (the human set the third goal, ADR-0031).
- 2026-12-11T00:12:11Z: 0000021-branch-reset-push set to active (first planned row).
- 2026-12-11T03:17:07Z: 0000021-branch-reset-push set to shipped (PR 20 squashed into main).
- 2026-12-11T03:17:10Z: 0000022-performance-gate-time set to active (first planned row).
- 2026-12-11T03:42:59Z: 0000022-performance-gate-time set to shipped (PR 21 squashed into main).
- 2026-12-11T03:43:02Z: 0000023-mcp-token-renewal set to active (first planned row).
- 2026-12-11T04:00:52Z: 0000023-mcp-token-renewal set to shipped (PR 22 squashed into main).
- 2026-12-11T04:00:59Z: 0000024-proximity-text-chat set to active (first planned row).
- 2026-12-11T04:35:30Z: 0000024-proximity-text-chat set to shipped (PR 23 squashed into main).
- 2026-12-11T04:35:40Z: 0000025-proximity-voice set to active (first planned row).
- 2026-12-11T05:58:32Z: 0000025-proximity-voice set to shipped (PR 24 squashed into main).
- 2026-12-11T21:52:52Z: 0000026 to 0000029 added as planned at orders 23 to 26 (the human set the fourth goal, ADR-0037).
- 2026-12-11T21:53:00Z: 0000026-tutorial-engine set to active (first planned row).
- 2026-12-11T22:16:59Z: 0000026-tutorial-engine set to shipped (PR 26 squashed into main).
- 2026-12-11T22:17:09Z: 0000027-tutorial-eventstorming set to active (first planned row).
- 2026-12-11T22:36:27Z: 0000027-tutorial-eventstorming set to shipped (PR 27 squashed into main).
- 2026-12-11T22:36:36Z: 0000028-tutorial-collaboration set to active (first planned row).
- 2026-12-11T22:59:06Z: 0000028-tutorial-collaboration set to shipped (PR 28 squashed into main).
- 2026-12-11T22:59:14Z: 0000029-tutorial-proximity set to active (first planned row).
- 2026-12-11T23:17:44Z: 0000029-tutorial-proximity set to shipped (PR 29 squashed into main).
- 2026-12-12T00:32:01Z: 0000030 to 0000033 added as planned at orders 27 to 30 (the human set the fifth goal, ADR-0042).
- 2026-12-12T00:36:29Z: 0000030-tutorial-voice-listener set to active (first planned row).
- 2026-12-12T01:14:43Z: 0000030-tutorial-voice-listener set to shipped (PR 31 squashed into main).
- 2026-12-12T01:15:05Z: 0000031-tutorial-reload-events set to active (first planned row).
- 2026-12-12T01:37:07Z: 0000031-tutorial-reload-events set to shipped (PR 32 squashed into main).
- 2026-12-12T01:37:16Z: 0000032-tutorial-progress-sync set to active (first planned row).
- 2026-12-12T02:04:58Z: 0000032-tutorial-progress-sync set to shipped (PR 33 squashed into main).
- 2026-12-12T02:05:04Z: 0000033-turn-production set to active (first planned row).
- 2026-12-12T02:38:11Z: 0000033-turn-production set to shipped (PR 34 squashed into main).
- 2026-12-12T02:47:28Z: 0000034 to 0000042 added as planned at orders 31 to 39 (the human set the sixth goal, ADR-0047).
- 2026-12-12T02:47:45Z: 0000034-mcp-start-timing-flake set to active (first planned row).
- 2026-12-12T03:04:11Z: 0000034-mcp-start-timing-flake set to shipped (PR 36 squashed into main).
- 2026-12-12T03:04:16Z: 0000035-tutorial-progress-rate-limit set to active (first planned row).
- 2026-12-12T03:22:56Z: 0000035-tutorial-progress-rate-limit set to shipped (PR 37 squashed into main).
- 2026-12-12T03:23:00Z: 0000036-tutorial-progress-snapshot-size set to active (first planned row).
- 2026-12-12T03:42:37Z: 0000036-tutorial-progress-snapshot-size set to shipped (PR 38 squashed into main).
- 2026-12-12T03:42:41Z: 0000037-mcp-request-timeout set to active (first planned row).
- 2026-12-12T03:59:55Z: 0000037-mcp-request-timeout set to shipped (PR 39 squashed into main).
- 2026-12-12T04:00:03Z: 0000038-storage-error-codes set to active (first planned row).
- 2026-12-12T04:16:28Z: 0000038-storage-error-codes set to shipped (PR 40 squashed into main).
- 2026-12-12T04:16:34Z: 0000039-chat-length-counter set to active (first planned row).
- 2026-12-12T04:32:12Z: 0000039-chat-length-counter set to shipped (PR 41 squashed into main).
- 2026-12-12T04:32:17Z: 0000040-chat-store-pruning set to active (first planned row).
- 2026-12-12T04:48:03Z: 0000040-chat-store-pruning set to shipped (PR 42 squashed into main).
- 2026-12-12T04:48:10Z: 0000041-undo-sticky-delete set to active (first planned row).
- 2026-12-12T05:05:37Z: 0000041-undo-sticky-delete set to shipped (PR 43 squashed into main).
- 2026-12-12T05:06:43Z: 0000042-coturn-start-argument set to active (first planned row).
- 2026-12-12T05:22:48Z: 0000042-coturn-start-argument set to shipped (PR 44 squashed into main).
- 2026-12-12T05:24:41Z: 0000043 to 0000048 added as planned at orders 40 to 45 (review after the last sixth-goal row, ADR-0058).
- 2026-12-12T05:25:04Z: 0000043-remote-delete-edit-focus set to active (first planned row).
- 2026-12-12T05:41:55Z: 0000043-remote-delete-edit-focus set to shipped (PR 45 squashed into main).
- 2026-12-12T05:42:03Z: 0000044-history-load-older-reset set to active (first planned row).
- 2026-12-12T05:57:16Z: 0000044-history-load-older-reset set to shipped (PR 46 squashed into main).
- 2026-12-12T05:57:34Z: 0000045-share-panel-fresh-list set to active (first planned row).
- 2026-12-12T06:13:18Z: 0000045-share-panel-fresh-list set to shipped (PR 47 squashed into main).
- 2026-12-12T06:13:25Z: 0000046-sign-out-failure set to active (first planned row).
- 2026-12-12T06:17:02Z: 0000049-event-stream-expiry-test added as planned at order 46 (the 0000046 baseline failed the 1-second token test once).
- 2026-12-12T06:21:33Z: 0000050-stopped-session-status added as planned at order 47 (the 0000046 browser check saw "Connected" after a failed sign-out).
- 2026-12-12T06:30:09Z: 0000046-sign-out-failure set to shipped (PR 48 squashed into main).
- 2026-12-12T06:30:16Z: 0000047-canvas-file-round-trip set to active (first planned row).
- 2026-12-12T06:47:08Z: 0000047-canvas-file-round-trip set to shipped (PR 49 squashed into main).
- 2026-12-12T06:47:15Z: 0000048-sync-server-config-manifest set to active (first planned row).
- 2026-12-12T07:02:44Z: 0000048-sync-server-config-manifest set to shipped (PR 50 squashed into main).
- 2026-12-12T07:02:53Z: 0000049-event-stream-expiry-test set to active (first planned row).
- 2026-12-12T07:17:58Z: 0000051-chat-spec-position-race added as planned at order 48 (the 0000049 Playwright run failed the far browser check once).
- 2026-12-12T07:24:38Z: 0000049-event-stream-expiry-test set to shipped (PR 51 squashed into main).
- 2026-12-12T07:24:46Z: 0000050-stopped-session-status set to active (first planned row).
- 2026-12-12T07:34:36Z: 0000052-stopped-canvas-edits added as planned at order 49 (the 0000050 browser check saw live edit controls on a stopped canvas).
- 2026-12-12T07:41:03Z: 0000050-stopped-session-status set to shipped (PR 52 squashed into main).
- 2026-12-12T07:41:11Z: 0000051-chat-spec-position-race set to active (first planned row).
- 2026-12-12T08:02:01Z: 0000051-chat-spec-position-race set to shipped (PR 53 squashed into main).
- 2026-12-12T08:02:07Z: 0000052-stopped-canvas-edits set to active (first planned row).
- 2026-12-12T08:19:36Z: 0000052-stopped-canvas-edits set to shipped (PR 54 squashed into main).
- 2026-12-12T08:22:56Z: 0000053-voice-rejoin-after-reconnect added as planned at order 50 (app review: each 5-minute token reconnect drops the person from the voice roster).
- 2026-12-12T08:22:56Z: 0000054-panel-catch-up-after-reconnect added as planned at order 51 (app review: pushes sent during a reconnect gap never reach an open panel).
- 2026-12-12T08:22:56Z: 0000055-agent-add-single-submit added as planned at order 52 (app review: a double click on Add agent issues two tokens and shows one secret).
- 2026-12-12T08:22:56Z: 0000056-import-status-announcement added as planned at order 53 (app review: the status region appears with its text, so screen readers miss it).
- 2026-12-12T08:22:56Z: 0000057-silent-renewal-retry added as planned at order 54 (app review: one failed renewal online replaces the canvas with the sign-in expired message).
- 2026-12-12T08:22:56Z: 0000058-mcp-feed-renewal-retry added as planned at order 55 (app review: one network failure during renewal makes get_changes refuse until a restart).
- 2026-12-12T08:23:07Z: 0000053-voice-rejoin-after-reconnect set to active (first planned row).
- 2026-12-12T08:38:38Z: 0000059-canvas-web-coverage-counts added as planned at order 56 (0000053 docs pass: Unit 245 and Integration 4 make 249, not 328).
- 2026-12-12T08:44:05Z: 0000053-voice-rejoin-after-reconnect set to shipped (PR 55 squashed into main).
- 2026-12-12T08:44:13Z: 0000054-panel-catch-up-after-reconnect set to active (first planned row).
- 2026-12-12T09:02:01Z: 0000054-panel-catch-up-after-reconnect set to shipped (PR 56 squashed into main).
- 2026-12-12T09:02:14Z: 0000060-chat-seq-reset-after-restart added as planned at order 57 (edge-case hunt: after a restart the open panel drops new messages with a known seq).
- 2026-12-12T09:02:14Z: 0000061-sticky-id-case added as planned at order 58 (edge-case hunt: an imported upper-case sticky id returns 404 from REST and MCP).
- 2026-12-12T09:02:14Z: 0000062-undo-delete-one-step added as planned at order 59 (edge-case hunt: one undo after an import can restore the wrong sticky).
- 2026-12-12T09:02:14Z: 0000063-text-length-code-points added as planned at order 60 (edge-case hunt: client limits count UTF-16 units and refuse valid emoji text).
- 2026-12-12T09:02:14Z: 0000064-far-sticky-centre added as planned at order 61 (edge-case hunt: a sticky beyond 1e9 cannot be centred and the page gives no feedback).
- 2026-12-12T09:02:25Z: 0000055-agent-add-single-submit set to active (first planned row).
- 2026-12-12T09:18:44Z: 0000055-agent-add-single-submit set to shipped (PR 57 squashed into main).
- 2026-12-12T09:18:47Z: 0000056-import-status-announcement set to active (first planned row).
- 2026-12-12T09:35:40Z: 0000056-import-status-announcement set to shipped (PR 58 squashed into main).
- 2026-12-12T09:35:42Z: 0000057-silent-renewal-retry set to active (first planned row).
- 2026-12-12T09:55:13Z: 0000057-silent-renewal-retry set to shipped (PR 59 squashed into main).
- 2026-12-12T09:55:15Z: 0000058-mcp-feed-renewal-retry set to active (first planned row).
- 2026-12-12T10:12:28Z: 0000058-mcp-feed-renewal-retry set to shipped (PR 60 squashed into main).
- 2026-12-12T10:12:36Z: 0000059-canvas-web-coverage-counts set to active (first planned row).
- 2026-12-12T10:34:43Z: 0000059-canvas-web-coverage-counts set to shipped (PR 61 squashed into main).
- 2026-12-12T10:34:49Z: 0000060-chat-seq-reset-after-restart set to active (first planned row).
- 2026-12-12T10:50:34Z: 0000060-chat-seq-reset-after-restart set to shipped (PR 62 squashed into main).
- 2026-12-12T10:50:42Z: 0000061-sticky-id-case set to active (first planned row).
- 2026-12-12T14:47:52Z: 0000061-sticky-id-case set to shipped (PR 63 squashed into main).
- 2026-12-12T14:47:58Z: 0000062-undo-delete-one-step set to active (first planned row).
- 2026-12-12T15:03:12Z: 0000062-undo-delete-one-step set to shipped (PR 64 squashed into main).
- 2026-12-12T15:03:19Z: 0000063-text-length-code-points set to active (first planned row).
- 2026-12-12T15:21:28Z: 0000063-text-length-code-points set to shipped (PR 65 squashed into main).
- 2026-12-12T15:21:36Z: 0000064-far-sticky-centre set to active (first planned row).
- 2026-12-12T15:48:04Z: 0000064-far-sticky-centre set to shipped (PR 66 squashed into main).
- 2026-12-12T15:51:56Z: 0000065-nul-text-refused added as planned at order 62 (edge-case hunt: text with U+0000 drops every history entry and fails tutorial progress).
- 2026-12-12T15:51:56Z: 0000066-far-sticky-export added as planned at order 63 (edge-case hunt: an export holding an older far sticky fails its own import).
- 2026-12-12T15:51:56Z: 0000067-nudge-clamped-position added as planned at order 64 (edge-case hunt: a nudge at the range edge announces an unclamped position).
- 2026-12-12T15:51:58Z: 0000065-nul-text-refused set to active (first planned row).
- 2026-12-12T15:52:59Z: 0000065-nul-text-refused outcome changed (P0: the browser writes text through Yjs, so a refusal would break typing and older canvases. The server stores a safe copy instead).
- 2026-12-12T16:10:10Z: 0000065-nul-text-refused set to shipped (PR 67 squashed into main).
- 2026-12-12T16:10:17Z: 0000066-far-sticky-export set to active (first planned row).
- 2026-12-12T16:24:07Z: 0000066-far-sticky-export set to shipped (PR 68 squashed into main).
- 2026-12-12T16:24:15Z: 0000067-nudge-clamped-position set to active (first planned row).
- 2026-12-12T16:39:02Z: 0000067-nudge-clamped-position set to shipped (PR 69 squashed into main).
- 2026-12-12T16:45:15Z: 0000068-reinvite-keeps-streams added as planned at order 65 (edge-case hunt: a same-role re-invite closes the member's sockets and ends the MCP feed).
- 2026-12-12T16:45:15Z: 0000069-owner-email-refresh added as planned at order 66 (edge-case hunt: an owner who claimed unverified can invite their own address).
- 2026-12-12T16:45:15Z: 0000070-blank-agent-name added as planned at order 67 (edge-case hunt: a name of spaces passes and shows blank in presence and chat).
- 2026-12-12T16:45:15Z: 0000068-reinvite-keeps-streams set to active (first planned row).
- 2026-12-12T17:03:54Z: 0000068-reinvite-keeps-streams set to shipped (PR 70 squashed into main).
- 2026-12-12T17:04:02Z: 0000069-owner-email-refresh set to active (first planned row).
- 2026-12-12T17:20:58Z: 0000069-owner-email-refresh set to shipped (PR 71 squashed into main).
- 2026-12-12T17:21:04Z: 0000070-blank-agent-name set to active (first planned row).
- 2026-12-12T17:38:23Z: 0000070-blank-agent-name set to shipped (PR 72 squashed into main).
- 2026-12-12T17:39:28Z: 0000071-offline-diff-sync added as planned at order 68 (edge-case hunt pass 3: an offline diff over 1 MiB closes with 1009 on every reconnect).
- 2026-12-12T17:39:28Z: 0000072-history-delete-merge added as planned at order 69 (edge-case hunt pass 3: an edit within 5 s merges into the same actor's delete entry).
- 2026-12-12T17:39:28Z: 0000073-share-panel-refresh added as planned at order 70 (edge-case hunt pass 3: a 404 on withdraw, remove, or revoke leaves the stale list).
- 2026-12-12T17:39:28Z: 0000074-mcp-chat-cursor added as planned at order 71 (edge-case hunt pass 3: read_chat refuses its numeric cursor as after).
- 2026-12-12T17:40:01Z: 0000071-offline-diff-sync set to active (first planned row).
- 2026-12-12T17:58:00Z: 0000071-offline-diff-sync set to shipped (PR 73 squashed into main).
- 2026-12-12T17:58:08Z: 0000072-history-delete-merge set to active (first planned row).
- 2026-12-12T18:14:20Z: 0000072-history-delete-merge set to shipped (PR 74 squashed into main).
- 2026-12-12T18:14:27Z: 0000073-share-panel-refresh set to active (first planned row).
- 2026-12-12T18:29:06Z: 0000073-share-panel-refresh set to shipped (PR 75 squashed into main).
- 2026-12-12T18:29:11Z: 0000074-mcp-chat-cursor set to active (first planned row).
- 2026-12-12T18:43:13Z: 0000074-mcp-chat-cursor set to shipped (PR 76 squashed into main).
- 2026-12-12T18:47:04Z: 0000075-fractional-coordinate-save added as planned (hunt pass 4 reproduced it).
- 2026-12-12T18:47:04Z: 0000076-catch-up-token added as planned (hunt pass 4 reproduced it).
- 2026-12-12T18:47:04Z: 0000077-history-catch-up-upsert added as planned (hunt pass 4 reproduced it).
- 2026-12-12T18:47:04Z: 0000078-mcp-history-before-bound added as planned (hunt pass 4 reproduced it).
- 2026-12-12T18:47:11Z: 0000075-fractional-coordinate-save set to active (first planned row).
- 2026-12-12T19:02:46Z: 0000075-fractional-coordinate-save set to shipped (PR 77 squashed into main).
- 2026-12-12T19:02:55Z: 0000076-catch-up-token set to active (first planned row).
- 2026-12-12T19:17:58Z: 0000076-catch-up-token set to shipped (PR 78 squashed into main).
- 2026-12-12T19:18:03Z: 0000077-history-catch-up-upsert set to active (first planned row).
- 2026-12-12T19:32:31Z: 0000077-history-catch-up-upsert set to shipped (PR 79 squashed into main).
- 2026-12-12T19:32:39Z: 0000078-mcp-history-before-bound set to active (first planned row).
- 2026-12-12T19:46:57Z: 0000078-mcp-history-before-bound set to shipped (PR 80 squashed into main).
- 2026-12-12T19:53:27Z: 0000079-history-catch-up-gap added as planned (hunt pass 5 reproduced it).
- 2026-12-12T19:53:27Z: 0000080-chat-restart-catch-up added as planned (hunt pass 5 reproduced it).
- 2026-12-12T19:53:27Z: 0000081-sticky-text-length-unit added as planned (hunt pass 5 reproduced it).
- 2026-12-12T19:53:27Z: 0000082-chat-body-cap added as planned (hunt pass 5 reproduced it).
- 2026-12-12T19:53:32Z: 0000079-history-catch-up-gap set to active (first planned row).
- 2026-12-12T20:10:02Z: 0000079-history-catch-up-gap set to shipped (PR 81 squashed into main).
- 2026-12-12T20:10:10Z: 0000080-chat-restart-catch-up set to active (first planned row).
- 2026-12-12T20:26:49Z: 0000080-chat-restart-catch-up set to shipped (PR 82 squashed into main).
- 2026-12-12T20:26:57Z: 0000081-sticky-text-length-unit set to active (first planned row).
- 2026-12-12T20:42:45Z: 0000081-sticky-text-length-unit set to shipped (PR 83 squashed into main).
- 2026-12-12T20:43:43Z: 0000082-chat-body-cap set to active (first planned row).
- 2026-12-12T20:59:48Z: 0000082-chat-body-cap set to shipped (PR 84 squashed into main).
- 2026-12-12T21:07:19Z: 0000083-email-lowercase-length added as planned (hunt pass 6 reproduced it).
- 2026-12-12T21:07:19Z: 0000084-lone-surrogate-storage added as planned (hunt pass 6 reproduced it).
- 2026-12-12T21:07:19Z: 0000085-view-centre-chat-limit added as planned (hunt pass 6 reproduced it).
- 2026-12-12T21:07:19Z: 0000086-stream-empty-note added as planned (hunt pass 6 reproduced it).
- 2026-12-12T21:07:24Z: 0000083-email-lowercase-length set to active (first planned row).
- 2026-12-12T21:23:37Z: 0000083-email-lowercase-length set to shipped (PR 85 squashed into main).
- 2026-12-12T21:23:45Z: 0000084-lone-surrogate-storage set to active (first planned row).
- 2026-12-12T21:42:05Z: 0000084-lone-surrogate-storage set to shipped (PR 86 squashed into main).
- 2026-12-12T21:42:12Z: 0000085-view-centre-chat-limit set to active (first planned row).
- 2026-12-12T21:56:49Z: 0000085-view-centre-chat-limit set to shipped (PR 87 squashed into main).
- 2026-12-12T21:56:56Z: 0000086-stream-empty-note set to active (first planned row).
- 2026-12-12T22:11:18Z: 0000086-stream-empty-note set to shipped (PR 88 squashed into main).
- 2026-12-12T22:18:06Z: 0000087-memory-canvas-unload added as planned (hunt pass 7 reproduced it).
- 2026-12-12T22:18:06Z: 0000088-export-case-variant-ids added as planned (hunt pass 7 reproduced it).
- 2026-12-12T22:18:06Z: 0000089-history-merge-kind added as planned (hunt pass 7 reproduced it).
- 2026-12-12T22:18:06Z: 0000090-mcp-sticky-id-schema-case added as planned (hunt pass 7 reproduced it).
- 2026-12-12T22:18:19Z: 0000087-memory-canvas-unload set to active (first planned row).
- 2026-12-12T22:34:53Z: 0000087-memory-canvas-unload set to shipped (PR 89 squashed into main).
- 2026-12-12T22:35:09Z: 0000088-export-case-variant-ids set to active (first planned row).
- 2026-12-12T22:49:06Z: 0000088-export-case-variant-ids set to shipped (PR 90 squashed into main).
- 2026-12-12T22:49:25Z: 0000089-history-merge-kind set to active (first planned row).
- 2026-12-12T23:03:48Z: 0000089-history-merge-kind set to shipped (PR 91 squashed into main).
- 2026-12-12T23:04:23Z: 0000090-mcp-sticky-id-schema-case set to active (first planned row).
- 2026-12-12T23:18:33Z: 0000090-mcp-sticky-id-schema-case set to shipped (PR 92 squashed into main).
- 2026-12-12T23:24:13Z: 0000091-sticky-lone-surrogate added as planned (hunt pass 8 reproduced it).
- 2026-12-12T23:24:13Z: 0000092-progress-stickies-shape added as planned (hunt pass 8 reproduced it).
- 2026-12-12T23:24:13Z: 0000093-progress-length-unit added as planned (hunt pass 8 reproduced it).
- 2026-12-12T23:24:13Z: 0000094-memory-invite-order added as planned (hunt pass 8 reproduced it).
- 2026-12-12T23:24:13Z: 0000095-mcp-doc-tool-count added as planned (hunt pass 8 reproduced it).
- 2026-12-12T23:24:31Z: 0000091-sticky-lone-surrogate set to active (first planned row).
- 2026-12-12T23:39:21Z: 0000091-sticky-lone-surrogate set to shipped (PR 93 squashed into main).
- 2026-12-12T23:39:28Z: 0000092-progress-stickies-shape set to active (first planned row).
- 2026-12-12T23:53:56Z: 0000092-progress-stickies-shape set to shipped (PR 94 squashed into main).
- 2026-12-12T23:54:04Z: 0000093-progress-length-unit set to active (first planned row).
- 2026-12-13T00:07:53Z: 0000093-progress-length-unit set to shipped (PR 95 squashed into main).
- 2026-12-13T00:07:58Z: 0000094-memory-invite-order set to active (first planned row).
- 2026-12-13T00:24:01Z: 0000094-memory-invite-order set to shipped (PR 96 squashed into main).
- 2026-12-13T00:24:04Z: 0000095-mcp-doc-tool-count set to active (first planned row).
- 2026-12-13T00:37:40Z: 0000095-mcp-doc-tool-count set to shipped (PR 97 squashed into main).
- 2026-12-13T00:42:21Z: 0000096-export-sticky-cap added as planned (hunt pass 9 reproduced it).
- 2026-12-13T00:42:21Z: 0000097-web-display-name-code-points added as planned (hunt pass 9 reproduced it).
- 2026-12-13T00:42:21Z: 0000098-long-username-kept added as planned (hunt pass 9 reproduced it).
- 2026-12-13T00:42:21Z: 0000099-main-config-check-order added as planned (hunt pass 9 reproduced it).
- 2026-12-13T00:42:21Z: 0000100-api-index-listen-host added as planned (hunt pass 9 reproduced it).
- 2026-12-13T00:42:23Z: 0000096-export-sticky-cap set to active (first planned row).
- 2026-12-13T00:58:25Z: 0000096-export-sticky-cap set to shipped (PR 98 squashed into main).
- 2026-12-13T00:58:28Z: 0000097-web-display-name-code-points set to active (first planned row).
- 2026-12-13T01:14:06Z: 0000097-web-display-name-code-points set to shipped (PR 99 squashed into main).
- 2026-12-13T01:14:14Z: 0000098-long-username-kept set to active (first planned row).
- 2026-12-13T01:29:17Z: 0000098-long-username-kept set to shipped (PR 100 squashed into main).
- 2026-12-13T01:29:22Z: 0000099-main-config-check-order set to active (first planned row).
- 2026-12-13T01:44:24Z: 0000099-main-config-check-order set to shipped (PR 101 squashed into main).
- 2026-12-13T01:44:30Z: 0000100-api-index-listen-host set to active (first planned row).
- 2026-12-13T01:59:43Z: 0000100-api-index-listen-host set to shipped (PR 102 squashed into main).
- 2026-12-13T01:59:52Z: 0000101-token-rate-limit-doc added as planned (hunt pass 10 reproduced it).
- 2026-12-13T01:59:52Z: 0000102-mcp-agent-token-expiry-doc added as planned (hunt pass 10 reproduced it).
- 2026-12-13T01:59:52Z: 0000103-progress-body-limit-doc added as planned (hunt pass 10 reproduced it).
- 2026-12-13T01:59:52Z: 0000104-web-subject-utf8-decode added as planned (hunt pass 10 reproduced it).
- 2026-12-13T01:59:52Z: 0000105-sync-server-port-check added as planned (hunt pass 10 reproduced it).
- 2026-12-13T01:59:52Z: 0000106-chat-crlf-line-break added as planned (hunt pass 10 reproduced it).
- 2026-12-13T02:00:06Z: 0000101-token-rate-limit-doc set to active (first planned row).
- 2026-12-13T02:15:33Z: 0000101-token-rate-limit-doc set to shipped (PR 103 squashed into main).
- 2026-12-13T02:15:40Z: 0000102-mcp-agent-token-expiry-doc set to active (first planned row).
- 2026-12-13T02:29:09Z: 0000102-mcp-agent-token-expiry-doc set to shipped (PR 104 squashed into main).
- 2026-12-13T02:29:16Z: 0000103-progress-body-limit-doc set to active (first planned row).
- 2026-12-13T02:43:00Z: 0000103-progress-body-limit-doc set to shipped (PR 105 squashed into main).
- 2026-12-13T02:43:09Z: 0000104-web-subject-utf8-decode set to active (first planned row).
- 2026-12-13T02:56:31Z: 0000104-web-subject-utf8-decode set to shipped (PR 106 squashed into main).
- 2026-12-13T02:56:38Z: 0000105-sync-server-port-check set to active (first planned row).
- 2026-12-13T03:10:23Z: 0000105-sync-server-port-check set to shipped (PR 107 squashed into main).
- 2026-12-13T03:10:29Z: 0000106-chat-crlf-line-break set to active (first planned row).
- 2026-12-13T03:24:49Z: 0000106-chat-crlf-line-break set to shipped (PR 108 squashed into main).
- 2026-12-13T03:26:28Z: hunt pass 11 added 0000107-mcp-send-chat-check and 0000108-email-subject-code-points (probes mcpcrlf.mts and emailunit.mts).
- 2026-12-13T03:26:37Z: 0000107-mcp-send-chat-check set to active (first planned row).
- 2026-12-13T03:40:01Z: 0000107-mcp-send-chat-check set to shipped (PR 109 squashed into main).
- 2026-12-13T03:40:10Z: 0000108-email-subject-code-points set to active (first planned row).
- 2026-12-13T03:56:28Z: 0000108-email-subject-code-points set to shipped (PR 110 squashed into main).
- 2026-12-13T12:14:50Z: hunt pass 12 added 0000109-mcp-import-doc-example and 0000110-mcp-read-chat-pair-check (probe mcp1.mts).
- 2026-12-13T12:14:53Z: 0000109-mcp-import-doc-example set to active (first planned row).
- 2026-12-13T12:31:01Z: 0000109-mcp-import-doc-example set to shipped (PR 111 squashed into main).
- 2026-12-13T12:31:08Z: 0000110-mcp-read-chat-pair-check set to active (first planned row).
- 2026-12-13T12:47:20Z: 0000110-mcp-read-chat-pair-check set to shipped (PR 112 squashed into main).
- 2026-12-13T12:50:04Z: hunt pass 13 added 0000111-yjs-single-value-fields and 0000112-health-other-methods (probes ycheck.mts and status.mts).
- 2026-12-13T12:50:04Z: 0000111-yjs-single-value-fields set to active (first planned row).
- 2026-12-13T13:06:30Z: 0000111-yjs-single-value-fields set to shipped (PR 113 squashed into main).
- 2026-12-13T13:06:40Z: 0000112-health-other-methods set to active (first planned row).
- 2026-12-13T13:29:28Z: 0000112-health-other-methods set to shipped (PR 114 squashed into main).
- 2026-12-13T13:29:29Z: hunt pass 14 added 0000113-yjs-sticky-list-content (probe ylist.mts).
- 2026-12-13T13:29:56Z: 0000113-yjs-sticky-list-content set to active (first planned row).
- 2026-12-13T13:46:17Z: 0000113-yjs-sticky-list-content set to shipped (PR 115 squashed into main).
- 2026-12-13T13:53:33Z: hunt pass 15 added 0000114-agent-name-email-refused (probe agent-email-name.mts).
- 2026-12-13T13:53:33Z: hunt pass 15 added 0000115-mcp-url-query-fragment (probes mcp-url-fragment.sh, mcp-url-query.mts).
- 2026-12-13T13:53:33Z: hunt pass 15 added 0000116-chat-seq-floor-spec (probe chatfloor.mts).
- 2026-12-13T13:53:36Z: 0000114-agent-name-email-refused set to active (first planned row).
- 2026-12-13T14:09:55Z: 0000114-agent-name-email-refused set to shipped (PR 116 squashed into main).
- 2026-12-13T14:10:02Z: 0000115-mcp-url-query-fragment set to active (first planned row).
- 2026-12-13T14:26:08Z: 0000115-mcp-url-query-fragment set to shipped (PR 117 squashed into main).
- 2026-12-13T14:26:24Z: 0000116-chat-seq-floor-spec set to active (first planned row).
- 2026-12-13T14:42:14Z: 0000116-chat-seq-floor-spec set to shipped (PR 118 squashed into main).
- 2026-12-13T14:45:03Z: hunt pass 16 added 0000117-mcp-feed-forbidden-ends-access (probe feed403.mts).
- 2026-12-13T14:45:03Z: hunt pass 16 added 0000118-presence-refused-call (probe presence403.mts).
- 2026-12-13T14:45:07Z: 0000117-mcp-feed-forbidden-ends-access set to active (first planned row).
- 2026-12-13T23:17:55Z: 0000117-mcp-feed-forbidden-ends-access set to shipped (PR 119 squashed into main).
- 2026-12-13T23:18:02Z: 0000118-presence-refused-call set to active (first planned row).
- 2026-12-13T23:34:18Z: 0000118-presence-refused-call set to shipped (PR 120 squashed into main).
- 2026-12-13T23:34:18Z: hunt pass 17 found no defect but skipped three areas. Hunt pass 18 covered them and found no defect.
- 2026-12-15T22:51:26Z: eighth goal added rows 0000119 to 0000125 as planned at orders 116 to 122 (ADR-0135). The independent code review runs as a hunt pass after them.
- 2026-12-15T22:52:08Z: 0000119-tutorial-progress-rate-limit set to active (first planned row).
- 2026-12-15T22:52:42Z: dropped 0000119, 0000120, and 0000122. They repeat shipped rows 0000035, 0000042, and 0000034.
- 2026-12-15T22:52:56Z: 0000121-coturn-certificate-renewal set to active (first planned row).
- 2026-12-15T23:09:02Z: 0000121-coturn-certificate-renewal set to shipped (PR 122 squashed into main).
- 2026-12-15T23:49:32Z: 0000123-playwright-browser-coverage set to active (first planned row).
- 2026-12-16T00:05:57Z: 0000126-firefox-canvas-tab-trap added as planned at order 121 (the 0000123 Firefox run found Tab stuck on the Canvas view). 0000124 and 0000125 move to 122 and 123.
- 2026-12-16T00:28:25Z: 0000123-playwright-browser-coverage set to shipped (PR 123 squashed into main).
- 2026-12-16T00:28:32Z: 0000126-firefox-canvas-tab-trap set to active (first planned row).
- 2026-12-16T00:29:20Z: 0000126 restated. Canvas view is the last Tab stop, and headless Firefox does not wrap Tab, so the fault lies in the test.
- 2026-12-16T00:48:48Z: 0000126-firefox-canvas-tab-trap set to shipped (PR 124 squashed into main).
- 2026-12-16T00:48:55Z: 0000124-canvas-load-test set to active (first planned row).
- 2026-12-16T01:11:58Z: 0000124-canvas-load-test set to shipped (PR 125 squashed into main).
- 2026-12-16T21:08:21Z: 0000125-facilitator-usability-kit set to active (first planned row).
- 2026-12-16T21:29:41Z: 0000125-facilitator-usability-kit set to shipped (PR 126 squashed into main).
- 2026-12-16T21:36:56Z: code review pass added 0000127-mcp-short-token-renewal as planned at order 124 (probe short.ts: 6 provider POSTs for 5 calls with expires_in 30). Review passes over the other areas found no defect (ADR-0135).
- 2026-12-16T21:36:56Z: the id counter read 0000043, below shipped ids. The agent set it to 0000128.
- 2026-12-16T21:37:01Z: 0000127-mcp-short-token-renewal set to active (first planned row).
- 2026-12-16T21:55:39Z: 0000127-mcp-short-token-renewal set to shipped (PR 127 squashed into main).
- 2026-12-18T00:51:00Z: ninth goal added rows 0000128 and 0000129 as planned at orders 125 and 126 (ADR-0142). The code review over the areas left out runs as a hunt pass after them.
- 2026-12-18T00:51:14Z: 0000128-clean-clone-baseline-install set to active (first planned row).
- 2026-12-18T01:11:11Z: 0000128-clean-clone-baseline-install set to shipped (PR 129 squashed into main).
- 2026-12-18T01:11:17Z: 0000129-backlog-id-counter-check set to active (first planned row).
- 2026-12-18T01:28:12Z: 0000129-backlog-id-counter-check set to shipped (PR 130 squashed into main).
- 2026-12-18T01:31:51Z: code review pass added 0000130, 0000131, and 0000132 as planned at orders 127 to 129 (ADR-0142).
- 2026-12-18T01:31:51Z: probes stop-race2.ts, hist-failed.test.tsx, and chatpad.test.ts confirmed them. Other candidates held no defect.
- 2026-12-18T01:32:00Z: 0000130-events-stop-late-upgrade set to active (first planned row).
- 2026-12-18T01:47:58Z: 0000130-events-stop-late-upgrade set to shipped (PR 131 squashed into main).
- 2026-12-18T01:47:59Z: 0000131-history-catch-up-after-failure set to active (first planned row).
- 2026-12-18T02:03:45Z: 0000131-history-catch-up-after-failure set to shipped (PR 132 squashed into main).
- 2026-12-18T02:03:46Z: 0000132-mcp-chat-trimmed-text set to active (first planned row).
- 2026-12-18T02:21:58Z: 0000132-mcp-chat-trimmed-text set to shipped (PR 133 squashed into main).
- 2026-12-19T19:47:04Z: tenth goal added rows 0000133 to 0000141 as planned at orders 130 to 138 (ADR-0148).
- 2026-12-19T19:47:04Z: 0000133-rest-access-recheck set to active (first planned row).
- 2026-12-19T20:14:13Z: 0000133-rest-access-recheck set to shipped (PR 136 squashed into main).
- 2026-12-19T20:14:51Z: 0000134-awareness-message-limits set to active (first planned row).
- 2026-12-19T21:10:58Z: 0000134-awareness-message-limits set to shipped (PR 137 squashed into main).
- 2026-12-19T21:12:28Z: 0000135-signed-in-user-limits set to active (first planned row).
- 2026-12-19T21:50:01Z: 0000135-signed-in-user-limits set to shipped (PR 138 squashed into main).
- 2026-12-19T21:50:49Z: 0000136-production-compose-split set to active (first planned row).
- 2026-12-19T22:17:49Z: 0000136-production-compose-split set to shipped (PR 139 squashed into main).
- 2026-12-19T22:18:23Z: 0000137-coturn-upgrade set to active (first planned row).
- 2026-12-19T22:37:13Z: 0000137-coturn-upgrade set to shipped (PR 140 squashed into main).
- 2026-12-19T22:37:35Z: 0000138-nginx-upgrade set to active (first planned row).
- 2026-12-19T22:53:50Z: 0000138-nginx-upgrade set to shipped (PR 141 squashed into main).
- 2026-12-19T22:54:34Z: 0000139-web-security-headers set to active (first planned row).
- 2026-12-19T23:14:34Z: 0000139-web-security-headers set to shipped (PR 142 squashed into main).
- 2026-12-19T23:15:16Z: 0000140-mcp-token-endpoint-check set to active (first planned row).
- 2026-12-19T23:34:32Z: 0000140-mcp-token-endpoint-check set to shipped (PR 143 squashed into main).
- 2026-12-19T23:34:54Z: 0000141-event-stream-url-token set to active (first planned row).
- 2026-12-19T23:49:52Z: 0000141-event-stream-url-token set to shipped (PR 144 squashed into main).
- 2026-12-20T03:05:30Z: eleventh goal added rows 0000142 to 0000147 as planned at orders 139 to 144 (ADR-0158).
- 2026-12-20T03:20:31Z: 0000142-oversized-body-answer set to active (first planned row).
- 2026-12-20T03:52:47Z: 0000142-oversized-body-answer set to shipped (PR 148 squashed into main).
- 2026-12-20T03:54:49Z: 0000143-database-test-stability set to active (first planned row).
- 2026-12-20T04:50:53Z: 0000143-database-test-stability set to shipped (PR 149 squashed into main).
- 2026-12-20T04:51:57Z: 0000144-live-edit-rate-limit set to active (first planned row).
- 2026-12-20T05:14:21Z: 0000144-live-edit-rate-limit set to shipped (PR 150 squashed into main).
- 2026-12-20T05:15:16Z: 0000145-security-policy set to active (first planned row).
- 2026-12-20T05:27:33Z: 0000145-security-policy set to shipped (PR 151 squashed into main).
- 2026-12-20T05:27:57Z: 0000146-claude-attribution-settings set to active (first planned row).
- 2026-12-20T05:56:31Z: 0000146-claude-attribution-settings set to shipped (PR 152 squashed into main).
- 2026-12-20T05:57:01Z: 0000147-production-rehearsal set to active (first planned row).
- 2026-12-20T06:22:58Z: 0000147-production-rehearsal set to shipped (PR 154 squashed into main).
- 2026-12-20T10:23:52Z: twelfth goal added row 0000148 as planned at order 145.
- 2026-12-20T10:24:27Z: 0000148-server-deployment set to active (first planned row).
- 2026-12-20T10:35:51Z: 0000148-server-deployment set to shipped (PR 157 squashed into main).
- 2026-12-20T10:35:52Z: the human added Terraform to the twelfth goal, as row 0000149 at order 146.
- 2026-12-20T10:35:52Z: 0000149-aws-terraform set to active (first planned row).
- 2026-12-20T10:48:33Z: 0000149-aws-terraform set to shipped (PR 158 squashed into main).
- 2026-12-20T13:14:05Z: thirteenth goal added rows 0000150 and 0000151 as planned at orders 147 and 148.
- 2026-12-20T13:14:43Z: 0000150-azure-backup set to active (first planned row).
- 2026-12-20T13:30:58Z: 0000150-azure-backup set to shipped (PR 160 squashed into main).
- 2026-12-20T13:33:13Z: 0000151-ovhcloud-server set to active (first planned row).
- 2026-12-20T13:43:25Z: 0000151-ovhcloud-server set to shipped (PR 161 squashed into main).
- 2026-12-25T02:08:13Z: fourteenth goal added rows 0000153 to 0000156 as planned at orders 149 to 152.
- 2026-12-25T02:08:14Z: 0000153-team-roles set to active (first planned row).
- 2026-12-25T09:27:15Z: 0000153-team-roles set to shipped (PR 166 squashed into main).
- 2026-12-25T09:30:55Z: 0000154-editor-invites set to active (first planned row).
- 2026-12-25T09:52:03Z: 0000154-editor-invites set to shipped (PR 167 squashed into main).
- 2026-12-25T09:52:51Z: 0000155-admin-centre set to active (first planned row).
- 2026-12-25T10:13:14Z: 0000155-admin-centre set to shipped (PR 168 squashed into main).
- 2026-12-25T10:16:19Z: 0000156-team-mail set to active (first planned row).
- 2026-12-25T10:42:06Z: 0000156-team-mail set to shipped (PR 169 squashed into main).
- 2026-12-26T14:49:10Z: 0000157-team-page-wording set to active (first planned row).
- 2026-12-26T15:14:14Z: 0000157-team-page-wording set to shipped (PR 172 squashed into main).
- 2026-12-26T15:14:24Z: 0000158-invitation-email set to active (first planned row).
- 2026-12-26T15:36:41Z: 0000158-invitation-email set to shipped (PR 173 squashed into main).
- 2026-12-26T16:34:24Z: 0000159-team-rules set to active (first planned row).
- 2026-12-26T17:16:23Z: 0000159-team-rules set to shipped (PR 175 squashed into main).
- 2026-12-26T17:16:29Z: 0000160-support-requests set to active (first planned row).
- 2026-12-26T17:36:36Z: 0000160-support-requests set to shipped (PR 176 squashed into main).
- 2026-12-26T17:36:49Z: 0000161-owner-email-change set to active (first planned row).
- 2026-12-27T02:11:30Z: 0000161-owner-email-change set to shipped (PR 177 squashed into main).
- 2026-12-27T04:58:51Z: seventeenth goal added row 0000162 as planned at order 158.
- 2026-12-27T04:58:51Z: 0000162-right-drag-pan-and-aggregate set to active (first planned row).
- 2026-12-27T05:16:57Z: 0000162-right-drag-pan-and-aggregate set to shipped (PR 179 squashed into main).
- 2026-12-27T05:28:06Z: eighteenth goal added rows 0000163 to 0000168 as planned at orders 159 to 164.
- 2026-12-27T05:44:19Z: 0000163-design-tokens set to active (first planned row).
- 2026-12-27T06:47:36Z: 0000163-design-tokens set to shipped (PR 182 squashed into main).
- 2026-12-27T07:04:37Z: 0000164-sign-in-theme set to active (first planned row).
- 2026-12-27T07:42:25Z: 0000164-sign-in-theme set to shipped (PR 184 squashed into main).
- 2026-12-27T07:57:17Z: 0000165-canvas-home set to active (first planned row).
- 2026-12-27T08:34:54Z: 0000165-canvas-home set to shipped (PR 186 squashed into main).
- 2026-12-27T08:48:50Z: 0000166-account-page set to active (first planned row).
- 2026-12-27T09:26:50Z: 0000166-account-page set to shipped (PR 188 squashed into main).
- 2026-12-27T09:52:48Z: 0000167-board-chrome set to active (first planned row).
- 2026-12-27T11:45:55Z: 0000167-board-chrome set to shipped (PR 190 squashed into main).
- 2026-12-27T11:59:26Z: 0000168-edit-in-place set to active (first planned row).
- 2026-12-27T14:35:23Z: 0000168-edit-in-place set to shipped (PR 192 squashed into main).
- 2026-12-27T15:16:54Z: the human asked for icon buttons and click-to-edit titles. Added row 0000169 as planned at order 165.
- 2026-12-27T15:16:54Z: 0000169-icon-buttons set to active (first planned row).
- 2026-12-27T16:11:35Z: 0000169-icon-buttons set to shipped (PR 194 squashed into main).
- 2026-12-27T16:48:55Z: nineteenth goal added rows 0000171 to 0000176 as planned at orders 167 to 172. Order 166 stays free for the smooth board row, id 0000170.
- 2026-12-27T16:54:39Z: the human widened the nineteenth goal. Added rows 0000177 to 0000184 as planned at orders 173 to 180.
- 2026-12-27T16:55:49Z: the human asked for a smooth, responsive board that draws effects only on visible stickies. Added row 0000170 as planned at order 166.
- 2026-12-27T16:55:49Z: 0000170-smooth-board set to active (first planned row).
- 2026-12-27T17:33:53Z: 0000170-smooth-board set to shipped (PR 198 squashed into main).
- 2026-12-28T00:12:31Z: 0000171-book-notation set to active (first planned row).
- 2026-12-28T01:04:33Z: 0000171-book-notation set to shipped (PR 200 squashed into main).
- 2026-12-28T01:45:34Z: 0000172-multi-select set to active (first planned row).
- 2026-12-28T02:32:44Z: 0000172-multi-select set to shipped (PR 202 squashed into main).
- 2026-12-28T02:57:12Z: 0000173-pivotal-events set to active (first planned row).
- 2026-12-28T04:33:34Z: 0000173-pivotal-events set to shipped (PR 204 squashed into main).
- 2026-12-28T04:33:34Z: 0000174-lanes-labels-frames set to shipped (bundled into PR 204 with 0000173).
- 2026-12-28T04:33:34Z: 0000182-connectors set to shipped (bundled into PR 204 with 0000173).
- 2026-12-28T04:50:27Z: 0000175-arrow-voting set to active (first planned row).
- 2026-12-28T06:21:18Z: 0000175-arrow-voting set to shipped (PR 206 squashed into main).
- 2026-12-28T06:21:18Z: 0000177-facilitator-controls set to shipped (bundled into PR 206 with 0000175).
- 2026-12-28T06:21:18Z: 0000179-walkthrough-progress set to shipped (bundled into PR 206 with 0000175).
- 2026-12-28T06:21:18Z: 0000180-authors-and-pins set to shipped (bundled into PR 206 with 0000175).
- 2026-12-28T06:52:17Z: 0000176-book-tutorial set to active (first planned row).
- 2026-12-28T07:40:40Z: 0000176-book-tutorial set to shipped (PR 209 squashed into main).
- 2026-12-28T07:40:40Z: 0000178-board-templates set to shipped (bundled into PR 209 with 0000176).
- 2026-12-28T07:40:40Z: 0000181-glossary-and-wrap-up set to shipped (bundled into PR 209 with 0000176).
- 2026-12-28T07:46:03Z: 0000183-mcp-board-building set to active (first planned row).
- 2026-12-28T08:53:13Z: 0000183-mcp-board-building set to shipped (PR 211 squashed into main).
- 2026-12-28T08:53:13Z: 0000184-mcp-facilitation-prompts set to shipped (bundled into PR 211 with 0000183).
- 2026-12-28T09:04:15Z: the human asked to close four gaps that bundle 4 left open. Added row 0000185 as planned at order 181.
- 2026-12-28T09:04:23Z: 0000185-agent-batch-polish set to active (first planned row).
- 2026-12-28T09:34:06Z: 0000185-agent-batch-polish set to shipped (PR 213 squashed into main).
- 2026-12-28T13:27:25Z: the human asked the MCP server to accept the web address of the app. Added row 0000186 as planned at order 182.
- 2026-12-28T13:27:25Z: 0000186-mcp-web-address set to active (first planned row).
- 2026-12-28T13:57:48Z: 0000186-mcp-web-address set to shipped (PR 215 squashed into main).
- 2026-12-28T14:05:43Z: the human asked to fix the bundle 5 feedback and the token expiry as bundle 6. Added row 0000191 as planned at order 183.
- 2026-12-28T14:05:43Z: 0000191-mcp-feedback-fixes set to active (first planned row).
- 2026-12-28T15:34:34Z: 0000191-mcp-feedback-fixes set to shipped (PR 217 squashed into main).
- 2026-12-28T18:48:15Z: the human said that phases and pivotal events differ, and asked to follow the book. Added row 0000193 as planned at order 184.
- 2026-12-28T18:48:19Z: 0000193-pivotal-events-and-formats set to active (first planned row).
- 2026-12-28T19:31:23Z: 0000193-pivotal-events-and-formats set to shipped (PR 220 squashed into main).
- 2026-12-29T01:46:25Z: the human said the Pivotal events lane does not follow the book. They asked for a dashed boundary line at each pivotal event. Added row 0000199 as planned at order 185.
- 2026-12-29T01:46:25Z: 0000199-pivotal-boundaries set to active (first planned row).
- 2026-12-29T02:27:52Z: 0000199-pivotal-boundaries set to shipped (PR 223 squashed into main).
- 2026-12-29T03:24:52Z: the human said real boards in the book are dense, and stickies often overlap. They asked that layouts stop adding space around each sticky. Added row 0000200 as planned at order 186.
- 2026-12-29T03:24:57Z: 0000200-dense-layout set to active (first planned row).
- 2026-12-29T04:03:55Z: 0000200-dense-layout set to shipped (PR 225 squashed into main).
- 2026-12-30T01:07:07Z: twentieth goal added rows 0000192, 0000194, 0000197, 0000195, 0000196, 0000198, and 0000152 as planned at orders 187 to 193 (ADR-0201).
- 2026-12-30T01:07:45Z: 0000192-mcp-bundle-7-gaps set to active (first planned row).
- 2026-12-30T02:01:21Z: 0000192-mcp-bundle-7-gaps set to shipped (PR 227 squashed into main).
- 2026-12-30T02:01:31Z: rows 0000192 to 0000152 at orders 187 to 193 now read `-` in the PR column, as every row does before it ships.
- 2026-12-30T02:14:16Z: 0000194-export-images set to active (first planned row).
- 2026-12-30T03:23:41Z: 0000194-export-images set to shipped (PR 229 squashed into main).
- 2026-12-30T03:23:41Z: 0000197-board-images-for-agents set to shipped (bundled into PR 229 with 0000194).
- 2026-12-30T03:29:58Z: the human asked to see expired agent tokens and to renew or rotate them. Added row 0000201 as planned at order 194, as bundle 6 of the twentieth goal.
- 2026-12-30T03:35:45Z: the human saw a hotspot land one column right of its pivotal event on the live board. Added row 0000202 as planned at order 190, between bundles 2 and 3 of the twentieth goal. Rows 0000195, 0000196, 0000198, 0000152, and 0000201 move to orders 191 to 195.
- 2026-12-30T03:35:50Z: 0000202-pivotal-event-columns set to active (first planned row).
- 2026-12-30T04:29:08Z: 0000202-pivotal-event-columns set to shipped (PR 232 squashed into main).
- 2026-12-30T04:40:00Z: the human saw the author's name sit flat under a hotspot on the live board. The human also asked to drop the agent spark and pale the aggregate. Added row 0000203 as planned at order 191, between bundles 2 and 3 of the twentieth goal. Rows 0000195, 0000196, 0000198, 0000152, and 0000201 move to orders 192 to 196.
- 2026-12-30T04:44:19Z: 0000203-sticky-look-fixes set to active (first planned row).
- 2026-12-30T05:19:55Z: 0000203-sticky-look-fixes set to shipped (PR 234 squashed into main).
- 2026-12-30T05:30:05Z: the human asked for emoji reactions on stickies, as in Miro. Added row 0000204 as planned at order 192, between bundles 2 and 3 of the twentieth goal. Rows 0000195, 0000196, 0000198, 0000152, and 0000201 move to orders 193 to 197.
- 2026-12-30T05:30:12Z: 0000204-emoji-reactions set to active (first planned row).
- 2026-12-30T06:27:24Z: 0000204-emoji-reactions set to shipped (PR 236 squashed into main).
- 2026-12-30T06:33:12Z: the human asked why the workshop format is a mode at all, and asked each format to guide the work. Added row 0000205 as planned at order 193, between bundles 2 and 3 of the twentieth goal. Rows 0000195, 0000196, 0000198, 0000152, and 0000201 move to orders 194 to 198.
- 2026-12-30T06:33:17Z: 0000205-formats-that-guide set to active (first planned row).
- 2026-12-30T07:16:42Z: 0000205-formats-that-guide set to shipped (PR 238 squashed into main).
- 2026-12-30T07:31:28Z: 0000195-export-pdf-poster set to active (first planned row).
- 2026-12-30T08:25:35Z: 0000195-export-pdf-poster set to shipped (PR 240 squashed into main).
- 2026-12-30T08:25:35Z: 0000196-export-wrap-up-report set to shipped (bundled into PR 240 with 0000195).
- 2026-12-30T08:28:45Z: the human asked for live cursors, edit outlines, and sticky locks after bundle 3. Added row 0000206 as planned at order 196. Rows 0000198, 0000152, and 0000201 move to orders 197 to 199.
- 2026-12-30T08:28:50Z: 0000206-live-cursors-and-locks set to active (first planned row).
- 2026-12-30T09:32:53Z: 0000206-live-cursors-and-locks set to shipped (PR 242 squashed into main).
- 2026-12-30T09:49:24Z: 0000198-export-snapshots set to active (first planned row).
- 2026-12-30T10:37:25Z: 0000198-export-snapshots set to shipped (PR 244 squashed into main).
- 2026-12-30T10:51:09Z: 0000152-miro-smooth-ui set to active (first planned row).
- 2026-12-30T11:23:58Z: 0000152-miro-smooth-ui set to shipped. The eighteenth goal built it, and ADR-0211 records the evidence. The PR is pending, as bundles 5 to 8 share one PR.
- 2026-12-30T11:23:58Z: 0000201-agent-token-renewal set to shipped (bundled with 0000152). The PR is pending, as bundles 5 to 8 share one PR.
- 2026-12-30T12:08:29Z: the human added rows 0000207 and 0000208 as bundles 7 and 8 of the twentieth goal. Both read shipped at orders 200 and 201, in the PR that bundles 5 to 8 share.
- 2026-12-30T12:52:18Z: rows 0000152, 0000201, 0000207, and 0000208 shipped in PR 246, squashed into main as 4f77ad9.
- 2026-12-30T14:27:50Z: the human found three gaps after the goal report. The server realm lacks the backend proximity client, CI jobs have no time limit, and CI pulls the proximity image on every run. Added row 0000209 as planned at order 202.
- 2026-12-30T14:27:59Z: 0000209-proximity-realm-and-ci-limits set to active (first planned row).
- 2026-12-30T15:18:34Z: 0000209-proximity-realm-and-ci-limits set to shipped (PR 249 squashed into main).
- 2026-12-30T15:43:39Z: the human found two gaps after 0000209. With an older settings file, Compose warns about a missing PROXIMITY_PUBLIC_URL. The first main run after a pin change builds the proximity image in each job. Added row 0000210 as planned at order 203.
- 2026-12-30T15:43:39Z: 0000210-quiet-compose-and-cache-warm-up set to active (first planned row).
- 2026-12-30T15:49:42Z: the live update from 0.48.0 left identity-db and postgres on the old network, so Keycloak stopped. Row 0000210 took the network check as REQ-003.
- 2026-12-30T16:05:20Z: 0000210-quiet-compose-and-cache-warm-up set to shipped (PR 252 squashed into main).
- 2026-12-30T16:16:30Z: the human asked to rename agent tokens and abbreviate long agent names on stickies. The human then reported the Chat panel faults and the missing version on the live server at 0.58.0. Added rows 0000211, 0000212, and 0000213 as planned at orders 204 to 206. One PR ships all three.
- 2026-12-30T16:16:40Z: 0000211-rename-agent-tokens set to active (first planned row).
- 2026-12-30T17:03:00Z: the human asked for chat with one person or a fixed group, as well as by proximity, and for direct voice. Added row 0000214 as planned at order 207. It ships in the same PR as 0000211.
- 2026-12-30T17:28:00Z: 0000211-rename-agent-tokens, 0000212-unavailable-panels, 0000213-show-version, and 0000214-direct-and-group-chat set to shipped (PR 254 squashed into main as d7206698).
- 2026-12-30T18:01:29Z: main CI run 52803719541 failed in direct-group-chat.spec.ts at two steps. Added row 0000215 as active at order 208. The spec's group helper raced the load of the groups.
- 2026-12-30T18:16:00Z: 0000215-group-spec-load-race set to shipped (PR 257 squashed into main as 38701137).
- 2026-12-30T18:38:14Z: main CI run 52811602776 failed in snapshots.test.tsx, as a full local run for 0000211 had. Added row 0000216 as active at order 209. The compare choices came one render after the list.
- 2026-12-30T19:02:21Z: 0000216-snapshot-compare-defaults set to shipped (PR 259 squashed into main as def5f63b).
- 2026-12-30T19:17:13Z: the browser install step failed on PRs 249, 254, and 259, because a retry met the package lock of the stopped try. Added row 0000217 as active at order 210.
- 2026-12-30T19:35:50Z: 0000217-browser-install-cache set to shipped (PR 261 squashed into main as ad67e8b2).
- 2026-12-30T20:09:25Z: the human asked for a CI job that runs both repositories' deploy files together. Added row 0000218 as active at order 211.
- 2026-12-30T20:32:43Z: 0000218-joint-install-ci set to shipped (PR 264 squashed into main as 862b47ec).
- 2026-12-31T04:50:00Z: the human asked for an icon per person in voice that is their voice position. Added row 0000219 as active at order 212.
- 2026-12-31T05:40:00Z: 0000219-voice-icons set to shipped (PR 266 squashed into main as 05bd2b13).
- 2026-12-31T06:30:00Z: the human asked to move the proximity pin to e39c650, product 0.90.0 and contract 1.1.0. Added row 0000220 as active at order 213.
- 2026-12-31T09:00:00Z: the human asked for a microphone indicator that shows the microphone is broadcasting. Added row 0000221 as active at order 214, in the pull request of 0000220.
- 2026-12-31T10:00:00Z: the human asked for sounds when others join and leave voice. Added row 0000222 as active at order 215, in the pull request of 0000220.
- 2026-12-31T07:00:00Z: 0000220-proximity-pin-0-90 set to shipped (PR 268 squashed into main as beccb31c).
- 2026-12-31T07:00:00Z: 0000221-microphone-indicator set to shipped (PR 268 squashed into main as beccb31c).
- 2026-12-31T07:00:00Z: 0000222-voice-join-sounds set to shipped (PR 268 squashed into main as beccb31c).
- 2026-12-31T07:10:00Z: the human asked for gitleaks in CI and in the Git hooks. Added row 0000223 as active at order 216.
- 2026-12-31T07:30:00Z: 0000223-secret-scanning set to shipped (PR 270 squashed into main as 2cd86bf1).
- 2026-12-31T07:50:00Z: the human asked to update the RAVINTIO North Star pack and run setup. Added row 0000224 as active at order 217.
- 2026-12-31T08:05:00Z: 0000224-north-star-update set to shipped (PR 272 squashed into main as 04bdd97d).
- 2026-12-31T08:14:33Z: the human ran setup, which turned off the secret scan hooks, and asked to fix the hooks. Added row 0000225 as planned at order 218.
- 2026-12-31T08:14:38Z: 0000225-hooks-both-sets set to active (first planned row).
- 2026-12-31T08:33:59Z: 0000225-hooks-both-sets set to shipped (PR 275 squashed into main as 41ef21d6).
- 2026-12-31T09:18:06Z: the human's twenty-first goal (SRE, named 2026-12-30) starts after the twentieth. Added row 0000226 as planned at order 219, one bundle of three features.
- 2026-12-31T09:18:26Z: 0000226-sre-safe-ops set to active (first planned row).
- 2026-12-31T10:17:54Z: 0000226-sre-safe-ops set to shipped (PR 277 squashed into main).
- 2026-12-31T11:17:50Z: the human said only the domain has an A record, the rest CNAME records. Added row 0000227 as planned at order 220.
- 2026-12-31T11:17:50Z: 0000227-dns-cname-guide set to active (first planned row).
- 2026-12-31T11:21:17Z: 0000227-dns-cname-guide set to shipped (PR 279 squashed into main).
- 2027-01-01T00:56:34Z: the human said board invites sent no email and should invite people who are not members. Added row 0000228 as planned at order 221, an addition to the twenty-first goal.
- 2027-01-01T00:56:41Z: 0000228-board-invite-email set to active (first planned row).
- 2027-01-01T02:07:36Z: 0000228-board-invite-email set to shipped (PR 281 squashed into main).
- 2027-01-01T11:57:35Z: the human said the invite page showed an empty email field and that people must pick a unique username. Added row 0000229 as planned at order 222, an addition to the twenty-first goal.
- 2027-01-01T11:57:42Z: 0000229-invite-username set to active (first planned row).
- 2027-01-01T13:09:58Z: 0000229-invite-username set to shipped (PR 283 squashed into main).
- 2027-01-01T14:43:49Z: the human said two fingers on a phone don't move the board on the live server. Added row 0000230 as planned at order 223, an addition to the twenty-first goal.
- 2027-01-01T14:43:54Z: 0000230-touch-pan set to active (first planned row).
- 2027-01-01T15:19:56Z: 0000230-touch-pan set to shipped (PR 285 squashed into main).
- 2027-01-02T06:18:50Z: the human's twenty-second goal starts after the twenty-first. Added rows 0000231 to 0000266 as planned at orders 224 to 259, in ten bundles that ADR-0237 lists.
- 2027-01-02T06:19:53Z: 0000231-touch-cursor-centre set to active (first planned row).
- 2027-01-02T06:23:17Z: 0000232-one-name-per-person set to active (bundle 1, in the pull request of 0000231).
- 2027-01-02T06:55:17Z: 0000231-touch-cursor-centre set to shipped (PR 287 squashed into main).
- 2027-01-02T06:55:17Z: 0000232-one-name-per-person set to shipped (bundled into PR 287 with 0000231).
- 2027-01-02T06:57:33Z: 0000233-board-items-model set to active (first planned row).
- 2027-01-02T06:57:38Z: 0000234-shape-library set to active (bundle 2, in the pull request of 0000233).
- 2027-01-02T06:57:38Z: 0000235-pen-highlighter-eraser set to active (bundle 2, in the pull request of 0000233).
- 2027-01-02T06:57:38Z: 0000236-text-and-plain-stickies set to active (bundle 2, in the pull request of 0000233).
- 2027-01-02T08:19:32Z: 0000233-board-items-model set to shipped (PR 288 squashed into main).
- 2027-01-02T08:19:39Z: 0000234-shape-library set to shipped (PR 288 squashed into main, with 0000233).
- 2027-01-02T08:19:39Z: 0000235-pen-highlighter-eraser set to shipped (PR 288 squashed into main, with 0000233).
- 2027-01-02T08:19:39Z: 0000236-text-and-plain-stickies set to shipped (PR 288 squashed into main, with 0000233).
- 2027-01-02T08:20:38Z: 0000237-connector-styles set to active (first planned row).
- 2027-01-02T09:19:17Z: 0000238-connector-routing set to active (bundle 3, in the pull request of 0000237).
- 2027-01-02T09:19:17Z: 0000239-snapping-and-guides set to active (bundle 3, in the pull request of 0000237).
- 2027-01-02T09:19:17Z: 0000240-align-distribute-tidy set to active (bundle 3, in the pull request of 0000237).
- 2027-01-02T09:34:25Z: 0000237-connector-styles set to shipped (PR 289 squashed into main).
- 2027-01-02T09:34:38Z: 0000238-connector-routing set to shipped (bundled into PR 289 with 0000237).
- 2027-01-02T09:34:38Z: 0000239-snapping-and-guides set to shipped (bundled into PR 289 with 0000237).
- 2027-01-02T09:34:38Z: 0000240-align-distribute-tidy set to shipped (bundled into PR 289 with 0000237).
- 2027-01-02T09:35:45Z: 0000241-minimap-and-zoom-to-fit set to active (first planned row).
- 2027-01-02T10:51:00Z: 0000242-mind-map set to active (bundle 4, in the pull request of 0000241).
- 2027-01-02T10:51:00Z: 0000243-board-search set to active (bundle 4, in the pull request of 0000241).
- 2027-01-02T10:51:00Z: 0000244-tags set to active (bundle 4, in the pull request of 0000241).
- 2027-01-02T11:21:39Z: 0000241-minimap-and-zoom-to-fit set to shipped (PR 290 squashed into main).
- 2027-01-02T11:21:50Z: 0000242-mind-map set to shipped (bundled into PR 290 with 0000241).
- 2027-01-02T11:21:50Z: 0000243-board-search set to shipped (bundled into PR 290 with 0000241).
- 2027-01-02T11:21:50Z: 0000244-tags set to shipped (bundled into PR 290 with 0000241).
- 2027-01-02T11:23:02Z: 0000245-rich-text set to active (first planned row).
- 2027-01-02T12:38:36Z: 0000246-images-and-files set to active (bundle 5, in the pull request of 0000245).
- 2027-01-02T12:38:36Z: 0000247-link-previews set to active (bundle 5, in the pull request of 0000245).
- 2027-01-02T12:38:36Z: 0000248-tables set to active (bundle 5, in the pull request of 0000245).
- 2027-01-02T12:38:36Z: 0000249-paste-lines-to-stickies set to active (bundle 5, in the pull request of 0000245).
