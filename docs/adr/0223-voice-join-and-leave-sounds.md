---
title: "ADR 0223: Join and leave sounds of voice"
summary: "While a person is in voice, a soft two-note chime plays when another person joins or leaves the same voice. It rises for a join and falls for a leave. It counts people, waits out reconnects, plays at most once per 1.5 s, and never reaches the voice service."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0223 - Join and leave sounds of voice

**Decided by:** human and agent. On 2026-12-31 the human asked for sound effects when others join and leave the board's voice. The coordinator set the rules. The agent chose the design below.
**Date:** 2026-12-31

## Context

A person in voice can't tell that someone joined or left without looking at the board or the **Voice** panel.

## Decision

- `voiceCues.ts` holds the engine. It keys on user ids, so a second tab of someone already in voice makes no sound.
- It works like this:
  - Joining voice yourself takes the people already there quietly.
  - A join plays two sine notes, E5 then A5, and a leave plays A5 then E5. Each sound lasts under half a second, at a gain of 0.06.
  - A leave waits 3 s. A rejoin in that time cancels both, so a reconnect makes no sound.
  - At most one sound plays per 1.5 s. Changes in between join into one sound and one message.
  - A single person's sound pans from their icon's place left or right of yours. One board width of 800 units pans fully. A burst, or a conversation's voice, plays from the centre.
- Each sound pairs with a polite message, such as "Alice joined voice" or "3 people joined voice". The message goes out even with the sounds off.
- `VoiceCueRunner` watches the people of the voice the person is in. Nearby voice uses the board's space. A group or direct conversation uses its side space. Only members reach a side space, so non-members learn nothing.
- The page makes the sound on its own `AudioContext`, which plays to the speakers. Nothing connects it to the microphone, so it never reaches the voice service.
- The **Voice** panel holds a **Join and leave sounds** switch, on by default. This browser keeps the choice in `localStorage`.

## Alternatives

| Option | Why not |
|--------|---------|
| Audio files | They add downloads and a licence to track. Two oscillators sound the same and cost nothing |
| A sound for each tab | A person with two tabs would chime twice, and a reload would chime as a leave and a join |
| A sound on every change | A page load or a big meeting would play a stream of chimes |

## Consequences

- Echo cancellation may still pick up the chime from speakers, as it would any page sound. Headphones avoid it.
- `voice-cues.spec.ts` needs Chromium's fake microphone, so Firefox and WebKit skip it.
