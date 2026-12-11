# Verification report - Proximity voice

**Feature:** 0000025-proximity-voice

## What ran

- The local test Keycloak, container `event-storming-keycloak-1`, with realm `eventstorming`.
- A sync server from `pnpm --filter @event-storming/sync-server start` on port 1234, with memory storage. It had `TURN_URLS` for loopback STUN and TURN and a random test `TURN_SECRET`.
- The canvas page from Vite on port 5173, pointed at that server and Keycloak.
- A Playwright script in Chromium with fake media devices. It signed in as `alice`, `bob`, and `carol` on the Keycloak page and drove the **Voice** panel by role.
- The same script called the ICE route with `fetch`. It opened raw Hocuspocus clients in Node to send voice messages.
- A second sync server on port 1298 ran with no TURN settings. A third start had a bad `TURN_URLS`.
- The coturn service from `docker compose up -d --wait coturn`, with the Compose default secret. A Chromium page linked two peer connections through it with `iceTransportPolicy: "relay"`.
- A `tsx` script called `chooseVoiceLinks` and `isVoiceOfferer` with the REQ-001 inputs.
- The agent stopped every server and removed the coturn container at the end.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| REQ-001 AC-1: no peers, no links | `tsx` call | verified | `chooseVoiceLinks` returned `[]`. |
| REQ-001 AC-2: link and drop ranges | `tsx` call | verified | With no links it returned `["p900"]`. With all three linked it returned `["p900","p1100"]`. |
| REQ-001 AC-3: the nearest 6 and bad peers | `tsx` call | verified | It returned `tieA`, `tieB`, then `n0` to `n3`. It skipped the infinite point. `isVoiceOfferer("a","b")` was true and the reverse false. |
| REQ-002 AC-1: join and roster | Raw Hocuspocus clients | verified | `alice` and `bob` each got a `voice-roster` with a random UUID `self` and the other as a named peer with its point. |
| REQ-002 AC-2: relay, move, and leave | Raw Hocuspocus clients | verified | An offer from `alice` reached `bob` with `from` equal to the `self` of `alice`. After `voice-leave`, `bob` got a roster with no peers. |
| REQ-002 AC-3: refusals and limits | Raw Hocuspocus clients and the server log | verified | The agent connection got `voice-refused`. With 50 people in voice, the 51st join got `voice-full`. 120 moves in 500 ms logged one `rate-limited` line. Each `voice-dropped` line held `canvasId` and `reason` only. The log held no signal body. |
| REQ-003 AC-1: no TURN settings | REST against the server on port 1298 | verified | A person got 200 with `{"iceServers":[],"ttl":3600}`. |
| REQ-003 AC-2: TURN credential | REST against the running server | verified | A person got 200 with both URLs and `ttl` 3600. The username held an expiry 3,600 s ahead and the subject. The credential matched an HMAC-SHA1 that the script made. |
| REQ-003 AC-3: access and settings checks | REST, a server start, and coturn | verified | An agent token got 403 `forbidden`. No token got 401. A person with a pending invite got 403. An unknown canvas got 404. A bad `TURN_URLS` made the start exit 1 with `turn-config-invalid`, naming `TURN_URLS`. No body or log line held the secret. coturn started healthy, and a relay-only link opened with a `use-auth-secret` credential. |
| REQ-004 AC-1: the panel before join | Browser click-through | verified | The **Voice** region showed the note and **Join voice**. The `getUserMedia` call count stayed 0. |
| REQ-004 AC-2: near peers link | Browser click-through in 3 browsers | verified | `alice` and `bob` listed each other under "Talking with" 260 ms after the joins. `carol`, panned 1,200 units away, read "Nobody nearby in voice". The page held one `audio` element with no controls. |
| REQ-004 AC-3: mute, leave, and errors | Browser click-through | verified | **Mute** set `aria-pressed` to true and the track `enabled` to false. **Leave voice** ended the track and showed **Join voice**. `bob` then read "Nobody nearby in voice". A refused microphone showed "Microphone blocked". The raw clients observed `voice-full`. The panel text "Voice is full" ran in `voice-panel.test.tsx` only. |

Not verifiable: none. One part of REQ-004 AC-3 rests on the unit test, as the last row says. Filling voice with 50 browsers in one run would exceed this machine.

## Checks

| Check | Result |
|-------|--------|
| Lint, `pnpm lint` | pass |
| Typecheck, `pnpm typecheck` | pass |
| Build, `pnpm build` | pass |
| Full suite, clean clone with PostgreSQL | 916 passed, 0 failed, 1 skipped |
| Playwright, `pnpm test:e2e` | 34 passed in P2, and `voice.spec.ts` passed again after the rework |
| Archetype gates | none installed |
