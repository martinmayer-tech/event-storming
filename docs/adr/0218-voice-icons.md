---
title: "ADR 0218: Voice icons on the board"
summary: "Each person in nearby voice shows as a person seen from above, with their first name below. The icon is their voice position for voice and nearby chat. It travels through Yjs awareness and eases on other pages. A facing cone lights by loudness once the proximity SDK gives a speaking list."
status: "partly superseded"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0218 - Voice icons on the board

**Decided by:** human and agent. On 2026-12-31 the human asked for a round icon per person in voice, which is their voice position. The human then chose the drawing: a person seen from above with a facing cone. The cone's lines light by loudness. The human set length alone to show loudness, and set colours to belong to the viewer. The proximity session set the SDK surface of contract 1.1.0. The agent chose the rest of the design below.
**Date:** 2026-12-31

## Context

The page sent the centre of the view as the person's voice position (ADR-0213). Nobody could see it. People could not tell who stood near them, or why a voice sounded quiet. Looking at another part of the board also moved a person out of their conversation.

## Decision

### The icon is the voice position

- While a person is in nearby voice, their icon is their position. The page sends it to the proximity service in place of the view centre. It reads the point every 250 ms and sends it only when it moved, as before.
- Nearby chat sends from the icon and shows the messages near it. Outside nearby voice, both use the view centre, as before.
- The icon stays where the person puts it while they pan or zoom. The person can look elsewhere without leaving their group.
- On each join, the page places the icon in the view, beside the icons already there. It tries rings around those icons, nearest first, and keeps 70 units between centres. With no icon in view, it takes the view centre.
- **Move voice** in the **Voice** panel puts the icon in the view in the same way.

### How icons travel

- Each page sends a `voice` awareness field: `{x, y, heading}` in whole board units and whole degrees, or null outside nearby voice. The pacer of ADR-0209 sends it with the cursor, so the cap of 40 updates in 10 s holds. A drag sends only the newest spot of each interval.
- The sync server's awareness filter keeps a checked `voice` field and drops a bad one alone. The field lives in awareness only. It never enters the Yjs document, history, snapshots, or exports.
- Other pages ease each icon in a straight line over 300 ms, one send interval, as for cursors. With reduced motion they place it at once.
- Icons come from awareness rather than from the SDK's list of people. Awareness carries the verified first name and the heading. It also reuses the pacer, the cap, and the easing that cursors already have.

### Names

- An icon shows the person's first name, or their username when the page knows no first name.
- The server reads the verified `given_name` claim, which the default Keycloak `profile` scope puts in the access token. It stamps the name beside the verified username, as `user.firstName` in awareness and `firstName` in the self message. A page never sends a name.
- A given name must hold a letter and no `@` or control character, and the server cuts it to 32 code points. An email never shows (ADR-0023).
- Colours differ between screens, so the name is what identifies a person. The label is a white pill with dark text and a faint edge, so it reads on any board colour and any sticky.
- Agents never join voice, so they never show an icon.
- The own icon stands for the person. The page skips any other awareness state with the person's own user id. A second tab or a stale state after a reload then shows no second icon.

### Group and direct voice

- Group and direct voice run in side spaces (ADR-0216). A switch leaves nearby voice first, so the page sends a null `voice` field. The icon leaves the board on every page.
- The page hides the icon rather than dim it with a label. A dimmed icon for each member would show who sits in a private conversation together. With no icon, the board shows nothing about who talks where.
- The **Voice** panel tells the person that their icon leaves the board while they talk in a conversation.

### The drawing

- `voiceIconShape.ts` holds one drawing object with three functions: the body, the faint cone, and the lit lines. A new drawing replaces that one file.
- The default draws a person from above, 50 px across at 100% zoom. Shoulders form an ellipse behind a head circle, with an ear on each side. Each part takes the light colour of the pair as its fill, with an edge in its dark colour.
- A facing cone of 50 degrees reaches 84 units ahead of the face. It holds 9 faint radial lines.
- Icons draw in the scene's PixiJS layer, above the stickies, the arrows, and the marquee. The name label never turns and keeps one size on screen at any zoom.

### Speaking

- While a person speaks, all 9 lines light together. A louder voice makes them reach further towards the cone's edge, and a quiet voice keeps them short. The width never changes. It may later show how wide a voice carries, once ears can turn.
- A soft brightness pulse travels out along the lines every 625 ms. The head and shoulders never move or change size, and nothing flashes.
- The shown level eases towards the source level. It rises in about 60 ms and falls in about 250 ms, so syllables and short pauses never flicker.
- With reduced motion, the lines still light by length, with no travelling pulse.
- One tick on the scene's ticker eases icons and draws lit lines. An icon at rest with no voice draws nothing per frame. A lit icon redraws its lines only, in 72 short strokes.

### The speaking list and the SDK

The vendored SDK, 0.88.1 at pin `46b31dd`, has no speaking list, so every cone stays faint for now. `speaking.ts` already reads the surface of the proximity SDK's contract 1.1.0, so moving the pin needs no other change:

- `chat.speaking` holds the sorted peer ids of this person and the voices that play on the page. The `speaking` event fires when it changes, about 2 or 3 times a second, with no hold. The fall time covers the gaps.
- `chat.level(peerId)` gives a level from 0 to 1, measured at the source. It has no event, so the layer reads it on each frame while someone speaks. It is 0 for anyone outside `chat.hearing`.
- The page maps peer ids to user ids through `chat.people`, and merges a person's tabs. Its own interface is `{ speaking: Set<userId>, level(userId) }`. Without `chat.level`, each speaker shows a fixed level of 0.3.
- A test stub, `globalThis.__eventStormingSpeakingStub`, fills the set for screenshots before the page loads. It changes only that screen's cones.

### Facing

- The SDK plays every voice to a listener who faces the top of the board. At pin `46b31dd`, a speaker's heading has no effect, and `move({x, y})` ignores other fields.
- So every icon faces the top of the board for now, which matches what people hear. The page still sends `heading` in awareness, and new icons face up.
- `VOICE_FACING_ENABLED` is off. Turned on, the own icon offers a handle on its front edge and takes Q and E in 15-degree steps. The page then calls `chat.face(degrees)` on each turn, and `chat.face(null)` on leaving voice. It draws others by `person.facing` from `chat.people`, and falls back to their awareness `heading`.
- Contract 1.1.0 turns a listener's ears. Others hear a speaker at full volume in front, 85% at the side, and 70% directly behind. Facing never changes who hears whom. The flag turns on with the pin move to a service that reports `person.facing`.

### Headphones

- Direction in voice needs stereo. Many wireless headsets switch to mono while their microphone is on.
- The **Voice** panel offers **Test headphones**. It plays a soft tone for 2 s that moves from the left ear to the right. A caption says what to listen for.
- The tone plays in its own Web Audio context at a peak gain of 0.12. It never reaches the microphone track or the proximity service, so it works in voice or out of it.
- A polite live region says when the sound starts and ends. A browser with no Web Audio gets a plain message instead.
- Beside the button, a short tip recommends wired headphones. A person can hide it, and the browser remembers that in local storage.

### Colours

- Ten colour pairs. Each dark line reaches 4.5:1 or more against white, and 3:1 or more against its own fill. A unit test checks both.
- Colours belong to the viewer. Each page gives a new person the colour that the fewest nearby icons wear, within 400 units. Ties go to the colour the fewest people wear, then to the first in the palette. The person keeps that colour on that screen while the page stays open.
- The person can choose their own icon's colour on their screen in the **Voice** panel. The page keeps the choice in local storage, and others' new icons avoid it.

### Moving an icon

- A drag of the own icon never moves or selects a sticky. A focusable button lies over the icon and takes the press, so the canvas never sees it. In PixiJS the icon also stops the press. A double-click on any icon makes no sticky. Others' icons take no press, so the board under them still works.
- The button's name is "Your voice position". Arrow keys move the icon 10 units, and Shift with an arrow moves it 50.
- After a move, a polite live region names the people near the icon. It speaks once the keys settle for 500 ms, at most once in 1.5 s.
- While the own icon is out of view, a marker at the edge of the board points to it. Its name is "Your voice position is out of view. Show it". A click or Enter centres the view on the icon and focuses it.
- The marker keeps clear of the floating panels, such as the tool rail, the top bar, and the dock. The layer measures them only while the marker shows.

## Alternatives

| Option | Why not |
|--------|---------|
| Icon positions from the SDK's list of people | It carries no first name and no heading, and it would need its own easing |
| A dimmed icon with a label in group voice | Several dimmed icons would show who talks together in a private group |
| A DOM or SVG layer for icons | Each icon would add DOM nodes per frame of a pan, where the PixiJS layer pans on the GPU |
| Colours from a hash of the user id | Neighbours could share a colour, and nobody could choose their own |
| Centre lines first, then outer lines, by loudness | The human chose length alone, so the width can later show how wide a voice carries |

## Consequences

- People see who stands near them and drag their icon to join a group. Everyone sees the groups form.
- Voice and nearby chat no longer follow the view in nearby voice. A person who pans away keeps talking with their group.
- The awareness state of each page holds one more small field.
- The cones stay faint until the pin moves to a service and SDK of contract 1.1.0.
- Facing stays visual and pointed up until the flag turns on.

## Revision

**Date:** 2027-01-02, for 0000232-one-name-per-person

ADR-0239 replaces the first name under the icon with the username. The full name rides awareness in place of the first name, and only the avatar tooltip shows it.

**Decided by:** agent
