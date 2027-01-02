---
title: "Discovery - 0000231-touch-cursor-centre"
summary: "Raw discovery-pass findings for bundle 1 of the twenty-second goal: the touch cursor and one name per person."
---
# Discovery - 0000231-touch-cursor-centre

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000231-touch-cursor-centre, cut from origin/main at b83b1d9f` |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.64.0`. Last archive: `plan/_archive/0000230-touch-pan-2027-01-01`.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- The bundle holds two rows: 0000231 and 0000232. Both come from backlog entries the human filed on 2027-01-02 after a test of the live server at 0.64.0.

### 0000231: the touch cursor

- `onPointerMove` in `listenForPan` of `src/canvas-web/src/StickyScene.tsx` sends each pointer move on the board as the cursor, in board units. A `pointerleave` sends null.
- A touch pointer moves only while a finger is down. A lifted finger fires `pointerleave`, so the cursor hides after each tap. Between taps, drags, and pinches it jumps.
- `session.setCursor` in `session.ts` rounds to whole units, drops a repeat, and hands the point to the awareness pacer.
- `setView` and `finishView` run on each pan and zoom. `viewCentre` in `viewport.ts` gives the board point at the centre of the canvas.
- On a phone the side panel covers nearly the whole width (`@media (max-width: 640px)`). The on-screen keyboard shrinks `window.visualViewport`, not the canvas.
- Constraining ADRs: ADR-0209 (live cursors), ADR-0236 (two-finger gestures).

### 0000232: one name per person

- The server names a person by `personName` in `presence.ts`: the verified `preferred_username`, which is the username since 0000229. Presence, the people root, chat, history, cursors, and holds all read it.
- `iconLabel` in `src/canvas-web/src/voiceIcons.ts` returns `firstName ?? name`, so the voice icon alone shows the first name (ADR-0218). The own icon does the same.
- The `firstName` field rides the awareness user, the self message, and the connection context. It comes from the `given_name` claim. No other view reads it.
- The top-bar avatars in **People on this canvas** show the name as their `title`.
- No mention feature exists yet. Comment threads and mentions are rows 0000250 and 0000251 of this goal.
- The Team page shows the first and last name beside the username already.
- Constraining ADRs: ADR-0023 (verified names), ADR-0218 (voice icons), ADR-0234 (usernames).

## Backlog

- 0000231-touch-cursor-viewport-centre: pulled in, as row 0000231.
- 0000232-one-name-per-person: pulled in, as row 0000232.
