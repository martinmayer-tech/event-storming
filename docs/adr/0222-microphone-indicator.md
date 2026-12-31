---
title: "ADR 0222: A microphone indicator beside Share"
summary: "While a person is in voice, a round microphone badge in their icon colour sits beside Share. A soft ring follows their own level. A select mutes, unmutes, or retries a stopped microphone."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0222 - A microphone indicator beside Share

**Decided by:** human and agent. On 2026-12-31 the human asked for a pulse icon with a microphone in the top left, to show that the microphone is broadcasting. The coordinator set the states and the words. The agent chose the design below.
**Date:** 2026-12-31

## Context

The **Voice** panel is the only place that shows whether the microphone is on. Once the panel closes, nothing on the board says that people can hear you.

## Decision

- `MicIndicator` sits in the board header, before **Share**. It shows only while the person is in voice: nearby, a group, or a direct conversation.
- `micState.ts` holds the model. It reads the voice switch and the active voice manager, and nothing else. It has four states:

| State | Look | Accessible name |
|-------|------|-----------------|
| Live | A microphone in a round badge of the own icon colour, with a green dot. A ring follows the level | "Microphone on, broadcasting to people near you. Mute", or the conversation's name in place of "people near you" |
| Muted | A crossed-out microphone in grey, with no ring | "Microphone muted. Unmute" |
| Lost | A crossed-out microphone in amber, with a warning mark | "Microphone stopped. Select to retry." |
| Not in voice | Hidden | none |

- The ring reads `level()` of the own user from the active space's speaking list on each frame. A CSS custom property carries the level, and the ring eases over 140 ms. The badge itself never changes size.
- A browser that can't measure the microphone gives level 0 while the person talks. The ring then shows 1.
- With less motion, the ring holds one steady width while the person talks, and moves on no frame.
- Conversation voice runs in a side space, so `VoiceSwitch.sideSpace()` gives its speaking list. A conversation's name reaches only its members, because only members join its voice.
- A select mutes or unmutes. On a lost microphone it joins the same voice again.
- A change says so politely in the page's live region: "Microphone muted.", "Microphone on, broadcasting to …", or "Microphone stopped. Select the microphone button to retry." A join says nothing, because the **Voice** panel already does.

## Alternatives

| Option | Why not |
|--------|---------|
| A badge on the avatar | The avatar opens the account menu, so one button would hold two actions |
| Pulse the whole badge | A change of size draws the eye on every word, and the human asked for subtle |
| Keep the indicator in the Voice panel | It's hidden whenever the panel is closed, which is the problem |

## Consequences

- The header gains one 36-pixel button while in voice. At narrow widths it wraps onto the second row with **Share**.
- `voice-mic.spec.ts` needs Chromium's fake microphone, so Firefox and WebKit skip it.
