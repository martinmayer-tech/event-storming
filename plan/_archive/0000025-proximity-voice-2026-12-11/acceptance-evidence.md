# Acceptance evidence - 0000025 proximity voice

## Checks

| Check | Result |
|-------|--------|
| Lint, typecheck, and build | pass |
| Full suite with PostgreSQL, clean clone | 916 passed, 0 failed, 1 skipped |
| Playwright suite | 34 passed |
| New tests | 4 in `board-model`, 11 in `sync-server`, 11 in `canvas-web`, 1 in the `e2e` realm check, and 1 Playwright spec. 3 more `canvas-api.test.ts` cases and 1 `main.test.ts` case cover the ICE route. |
| docs-check `check` and `ship` | exit 0 |
| Archetype gates | none installed |

Self-corrections: 0 in P3. P2 logged 1 `Rework:` line for REQ-004 (U5).

## Security

Overall risk: low. No critical, high, or medium finding.

- S-001 (low, accepted): ICE candidates show each linked peer the address of the other browser.
- S-002 (low, mitigated): the page answered an offer from any roster peer. It now answers only a peer it chooses (`src/canvas-web/src/voice.ts`).
- S-003 and S-004 (low, accepted): Compose uses a local default `TURN_SECRET`, and coturn runs without TLS on loopback ports. The README lists both as limits.
- S-005 (low, accepted): the roster shows names and view centres to people in voice.
- S-006 to S-008 (mitigated): strict message parsing, a rate limit, shape checks in the browser, and a 1-hour HMAC credential.

## Execution

| Criterion | Outcome |
|-----------|---------|
| REQ-001 AC-1 to AC-3 | verified with a `tsx` call. The link and drop radii, the cap of 6, the tie break, and the offerer rule held. |
| REQ-002 AC-1 to AC-3 | verified with raw Hocuspocus clients. Rosters and a relayed offer arrived. An agent got `voice-refused`, and the 51st join got `voice-full`. A flood logged one line with no signal body. |
| REQ-003 AC-1 to AC-3 | verified against running servers. The credential matched an HMAC-SHA1 with a 3,600 s expiry. An agent got 403, and a bad `TURN_URLS` stopped the start. coturn relayed a relay-only link. |
| REQ-004 AC-1 to AC-3 | verified in Chromium with fake media. No microphone opened before join. Near browsers linked in 260 ms, and a far one talked with nobody. Mute, leave, and "Microphone blocked" behaved as specified. The "Voice is full" panel text ran in `voice-panel.test.tsx`. |

Not verifiable: none. Missing programs: none.

## Docs edit pass

- Changed docs: `README.md`, ADR-0036, `docs/agent-api.md`, and 5 system docs.
- Edits: 12, in 4 docs. Cycles: 2. Final `prose-check.mjs` exit code: 0.
- The word limits forced trims in `docs/api-index.md` and `docs/architecture-overview.md`. Each trimmed fact remains in `openapi.yaml` or its ADR.
