---
title: "ADR 0206: Emoji reactions on stickies"
summary: "People react to a sticky with one of seven emoji, as in Miro. A per-person Yjs root holds the reactions, and the sync server lets each person change only their own. Pills with counts sit on the sticky's bottom line and turn with a diamond, in the app and in board images. Agents read the counts, and the facilitator can hide them while a vote is open."
status: "accepted"
component: "canvas-web"
version: "0.52.0"
---
# ADR-0206 - Emoji reactions on stickies

**Decided by:** the human asked for emoji reactions on stickies, as in Miro, on 2026-12-30. The agent chose the store, the rules, the geometry, and the hide rule.
**Date:** 2026-12-30

## Context

A person can vote on a hotspot during a dot vote and pin a sticky to show interest (ADR-0191). Neither gives a light way to agree, disagree, or laugh at a sticky at any time. Miro offers emoji reactions on its stickies, and the human asked for the same.

ADR-0205 placed the author's name and the pins along the bottom edge of a sticky's own frame, turned with a hotspot or opportunity diamond. Board images draw what the scene draws through one renderer (ADR-0203).

## Decision

### The reactions

- A person picks from seven reactions: 👍, 👎, ❤️, 😂, 😮, ❓, and 🔥.
- One person gives each reaction at most once per sticky. A second pick takes it back.
- A person may react to at most 500 stickies on one canvas.

### The store

- A new Yjs root, `reactions`, holds one entry per subject, as `votes` and `pins` do. The entry maps each sticky id to the reactions that person gave it.
- The root stores short ids such as `thumbs-up`, never the emoji. An emoji's variation selector then never splits one reaction in two.
- The board-model check refuses an entry that is not a map of sticky ids to lists of distinct, known reactions. It also refuses an entry past 500 stickies.
- The canvas file leaves the reactions out, as it leaves out the votes, the pins, and the authors.
- A deleted sticky's reactions stay in the root until their person toggles them, and no reader counts them.

### The server rules

- A person changes only their own entry. An owner may not clear someone else's reactions, unlike a ballot.
- A viewer gives no reaction. The update check refuses one from a viewer even if the connection is not read-only.
- A REST write has no writer, so the check refuses any REST change to the root. Agents read reactions and give none.

### The pills

- Each reaction on a sticky shows as a pill with its emoji and count. The most given comes first, then picker order. A count past 99 reads "99+".
- The pills sit on the bottom line of the shape's own frame, right-aligned against the pins. The author's name keeps 40 pixels on the left and clips to the room left.
- On a hotspot or opportunity, the pills turn with the diamond and stay inside it, through `shapePoint` of ADR-0205.
- When the room runs out, the pills that do not fit fold into one "+N" pill at the end of the row.
- A pill that holds the person's own reaction draws pale blue with a blue edge.
- `reactionRow` in `badgeLook.ts` holds the geometry. The scene and the image renderer both read it.

### Picking and access

- The edit menu of a selected sticky gains **Add a reaction**. It opens a picker of seven buttons, each named with its emoji and word, such as "👍 Thumbs up". Each shows with `aria-pressed` whether the person gave it.
- A pick toggles the reaction, closes the picker, and announces the change in the live region. Escape closes the picker and gives focus back to its button.
- On the selected sticky, a button sits over each drawn pill, at the same place and turn. Its accessible name reads such as "👍 3, you reacted". A press toggles the reaction, and hover lists who gave it.
- The "+N" button opens the picker. The picker's 36 pixel buttons give the same toggles at full target size. So the 16 pixel pill buttons meet WCAG 2.2 target size through that equivalent.
- A viewer sees the pills and no picker. The Stickies list names each sticky's reactions in text, such as "Reactions: 👍 3, ❤️ 1".

### Hiding reactions during a vote

- The facilitator ticks **Hide reactions during the vote** in the Vote section. The workshop root stores `hideReactions`, which only an owner changes.
- While the setting holds and a vote is open, no page draws a pill or offers the picker. Board images draw none, and the sticky routes give no counts.
- The reveal shows them again, since no open vote remains to sway. Hiding deletes nothing.
- `GET /workshop` reports `reactionsHidden`, and the board summary says the facilitator hides them.

### Board images

- Board images draw the pills as the scene does, turned on a diamond. A new `reactions` include part turns them off. An image has no reader, so no pill draws as the reader's own.
- Board images draw no pins, so their pills end at the right inset where the scene's end beside the pins.
- The app's export and the server's SVG write each emoji as text. A browser draws it with its colour emoji font.
- The server's PNG rasteriser holds Inter alone and no emoji font. It draws seven small vector marks of its own in place of the emoji, with the same pill, count, and place.

### Agents

- `GET /stickies` and `GET /stickies/{stickyId}` add a `reactions` field, such as `{"👍": 3}`, to each sticky with a reaction. So `get_sticky` and `list_stickies` report the counts.
- The board summary lists the stickies with reactions, most reacted first, with their counts.
- `get_board_image` takes the `reactions` include part.
- No route or tool lets an agent react. A reaction stands for a person's view in the room, and an agent's view belongs in a sticky or the chat.

## Alternatives

- **Store the emoji in the root.** A page that sends ❤ with a variation selector and one that sends it without would count two reactions.
- **One shared map per sticky.** Each person would write into a shared value, so the server could not tell whose change it checks, and two edits would race.
- **Pills outside the sticky's edge, as Miro draws them.** On a dense board they would cover the next sticky, and on a diamond they would hang outside the shape.
- **Let agents react.** An agent could flood the board with reactions, and the counts would stop meaning what people think.
- **Bundle an emoji font on the server.** A colour emoji font adds megabytes and a licence to check, and resvg draws no bitmap emoji. Seven vector marks cost a few hundred bytes.
- **Hide reactions for the whole vote, reveal included.** After the reveal no open vote remains to sway, and the reactions help the talk about the results.

## Consequences

- People agree, disagree, or laugh at a sticky with one press, and everyone sees the counts at once.
- The bottom line of a sticky now holds the name, the pills, and the pins. A long name clips sooner on a sticky with many reactions.
- A facilitator keeps reactions from swaying a dot vote.
- Agents see which stickies people care about, from the API, the summary, and the image.
- Reactions travel in the shared document, as ballots do. A member who reads the raw document can see who reacted, even while the app hides them.
