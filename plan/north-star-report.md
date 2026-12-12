---
title: "North Star Report"
summary: "What the agent built towards the north star, and what remains open."
---
# North Star Report

**Achieved:** 2026-12-12T02:38:36Z
**North star:** `plan/north-star.md`

## Summary

The product is a real-time EventStorming canvas for people and agents, at version 0.24.0. People sign in through Keycloak, and agents use scoped tokens, a REST API, an event stream, and an MCP server. The canvas syncs through Yjs, works offline, persists in PostgreSQL, and supports proximity chat and voice. An in-app tutorial of 23 steps teaches an eventstorming.com session and the collaboration features by doing each step on a real canvas. The fifth goal made the tutorial sturdier and voice deployable:
- The voice step completes only when a second person hears the learner.
- A reload keeps the actions of the current step.
- The sync server keeps each person's progress, so it follows them to any browser.
- A Compose override runs coturn with the deployment's own secret, TLS certificate, and public address.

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

## Stops

| Feature id | Stop | Resolution |
|-----------|------|-----------|
| 0000021-branch-reset-push | North-star conflict: the PR changed the pack, so CI ran the pack suite, and 5 inherited pack tests failed against ADR-0005 | The human chose to fix the 5 pack tests in this project and added WebRTC to the stack |
| 0000033-turn-production | GitHub access dropped during the CI wait for PR #34 | The human reconnected GitHub, and the merge went ahead |

## Open items

- 0000034 (backlog, open): an `agent-mcp` start test measured 2,023 ms against its 2,000 ms limit once in CI.
- The tutorial progress route sets no per-person rate limit. One row per person and canvas and a 256 KiB cap bound it (ADR-0045).
- The operator issues and renews the coturn certificate outside the app (ADR-0046).
- The coturn image logs an empty "Unknown argument" error at start, with or without the override. coturn runs all the same.
