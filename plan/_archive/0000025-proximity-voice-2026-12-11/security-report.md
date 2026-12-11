---
title: "Security Report - Proximity voice"
summary: "Security review of the voice roster and signal relay, the ICE route, coturn in Compose, and the browser voice panel."
status: "active"
version: "0.16.0"
---
# Security Report - Proximity voice

**Feature:** 0000025-proximity-voice
**Version:** 0.16.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `board-model`, `sync-server`, `canvas-web`, `e2e`, `docker-compose.yml`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `canvas-web` | WebRTC ICE candidates give each linked peer the network address of the other browser. Only canvas members who joined voice and sit near each other link. | Keep the panel note that voice links browsers directly. A deployment may set a relay-only policy later. | accepted |
| S-002 | low | access | `canvas-web` | Before the P2 rework, `handleSignal` in `src/canvas-web/src/voice.ts` answered an offer from any roster peer. A far peer could open a link to a microphone. The page now answers only a peer that `chooseVoiceLinks` picks. `voice-manager.test.ts` covers it. | None. | mitigated |
| S-003 | low | config | `docker-compose.yml` | The coturn service and the sync server share the default `TURN_SECRET` `eventstorming-turn-secret`. Compose binds port 3478 and the relay range to `127.0.0.1`. | The README marks it as a local default, as for `POSTGRES_PASSWORD`. A shared deployment sets its own secret. | accepted |
| S-004 | low | config | `docker-compose.yml` | coturn runs with `--no-tls` and no `--denied-peer-ip` ranges. A credential holder could relay to a private address. WebRTC media stays DTLS-SRTP encrypted end to end. The ports listen on loopback only. | Before a shared deployment, add TLS, a public address, and denied private peer ranges. The README limits list it. | accepted |
| S-005 | low | data-exposure | `sync-server` | The roster gives every member in voice the names and view centres of the others in voice on that canvas. The presence list already shows the names. | None beyond ADR-0036. | accepted |
| S-006 | informational | injection | `sync-server` | `parseVoiceMessage` in `src/sync-server/src/voice.ts` takes exact keys, finite points, peer ids of 1 to 64 characters, and a signal object of at most 16 KiB. The server never reads the signal. Each connection may send 100 messages per 10 s. | None. | mitigated |
| S-007 | informational | injection | `canvas-web` | `parseStatelessMessage` checks each voice push. `readDescription` and `readCandidate` keep only known signal fields. `VoicePanel.tsx` renders names as React text nodes. | None. | mitigated |
| S-008 | informational | credential | `sync-server` | `iceServersFor` in `src/sync-server/src/iceServers.ts` returns a 1-hour HMAC-SHA1 credential bound to the subject. The secret never leaves the server. `parseTurnConfig` refuses a secret under 16 characters, and its error never holds the secret. | None. | mitigated |

No critical, high, or medium finding exists.

## Injection points

- The voice messages enter through `onStateless` in `src/sync-server/src/index.ts`. The rate check runs before the parse, and the parse refuses any extra key.
- A signal reaches only a peer in the sender's canvas roster. A signal to another canvas gets `unknown-peer`.
- The browser passes a session description and a candidate to the WebRTC API only after a shape check.

## Credential handling

- The ICE route reuses the `/api/v1` access check. An agent token gets 403 `forbidden`, and no token gets 401.
- The real run scanned the ICE body and the server log for the test secret and found neither.
- The Compose default secret is a named local default, not a credential from any environment.

## Path traversal

- No voice code reads or writes a file. The canvas id passes the existing `isValidCanvasId` check.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| `coturn/coturn` container image | 4.6 | none known to the agent for 4.6.x at review time | - | Pin a patch tag before a shared deployment |

The run adds no npm package. `pnpm-lock.yaml` has no change.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Address exposure (R-001) | A linked peer reads ICE candidates | `canvas-web` | high | low | Members only, near only, and the panel note | S-001 |
| Signal flood (R-002) | A client loops voice messages | `sync-server` | medium | medium | 100 per 10 s, 16 KiB per signal, 50 people per canvas, one log line per flood | none |
| Cross-canvas signal (R-003) | A client names a peer on another canvas | `sync-server` | low | high | Lookup in the sender's canvas roster only. `voice-signalling.test.ts` covers it. | none |
| Secret leak (R-004) | A response or log holds `TURN_SECRET` | `sync-server` | low | high | HMAC credential only, and scans in tests and the real run | none |
| Default secret kept (R-005) | A deployment keeps the Compose default | `docker-compose.yml` | medium | medium | README note and loopback ports | S-003 |
| Audio or signal on disk (R-006) | A log line or a store holds a signal | `sync-server` | low | high | Audio flows between browsers. `voice-dropped` holds `canvasId` and `reason` only. | none |
| Far eavesdropper | A far peer offers to a near microphone | `canvas-web` | medium | medium | The page answers only a peer it chooses (S-002) | none |
| Open relay | A credential holder relays to private hosts | `docker-compose.yml` | low | medium | Loopback ports and members-only credentials | S-004 |

## Risk register cross-reference

| Risk | Status in the code |
|------|--------------------|
| R-001 | Accepted as S-001 |
| R-002 | Mitigated by the rate limit, the size cap, and the people cap |
| R-003 | Mitigated by the roster lookup per canvas |
| R-004 | Mitigated by the HMAC credential and the log scans |
| R-005 | Accepted as S-003 |
| R-006 | Mitigated. No log line holds a signal body or a point. |
| R-007 | Mitigated. `voice.spec.ts` passed in local Chromium with the fake device flags. |
| R-008 | Mitigated by `isVoiceOfferer` and its unit test |
| R-009 | Open until CI runs the Compose job. coturn started healthy locally with `--wait`. |
| R-010 | Mitigated. The canvas-web and Playwright suites pass with the **Voice** button. |

## Top actions before production

1. Set a strong `TURN_SECRET` per deployment.
2. Run coturn with TLS on a public address, and deny private peer ranges.
