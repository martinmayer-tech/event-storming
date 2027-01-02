---
title: "Test Coverage: Board Model"
summary: "The tests that cover the board model."
status: "active"
version: "0.16.11"
---
# Test Coverage - Board Model

**Component:** board-model
**Suites:** `src/board-model/test/board-model.test.ts`, `src/board-model/test/sticky-kinds.test.ts`, `src/board-model/test/canvas-json.test.ts`, `src/board-model/test/convergence.test.ts`, `src/board-model/test/schema.test.ts`, `src/board-model/test/phases.test.ts`, and `src/board-model/test/sticky-note.test.ts` (Vitest)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 665 |
| Integration | 0 |
| End-to-end | 0 |

| File | Tests |
|------|-------|
| `src/board-model/test/board-model.test.ts` | 11 |
| `src/board-model/test/sticky-kinds.test.ts` | 11 |
| `src/board-model/test/canvas-json.test.ts` | 58 |
| `src/board-model/test/convergence.test.ts` | 100, one per seed |
| `src/board-model/test/schema.test.ts` | 41 |
| `src/board-model/test/phases.test.ts` | 18 |
| `src/board-model/test/sticky-note.test.ts` | 25 |
| `src/board-model/test/chat.test.ts` | 6 |
| `src/board-model/test/canvas-cap.test.ts` | 4 |
| `src/board-model/test/canvas-name.test.ts` | 10 |
| `src/board-model/test/book-notation.test.ts` | 4 |
| `src/board-model/test/board-objects.test.ts` | 19 |
| `src/board-model/test/workshop.test.ts` | 26 |
| `src/board-model/test/guided-content.test.ts` | 16 |
| `src/board-model/test/agent-batch.test.ts` | 13 |
| `src/board-model/test/agent-batch-v2.test.ts` | 21 |
| `src/board-model/test/arrange.test.ts` | 17 |
| `src/board-model/test/formats-pivotal.test.ts` | 13 |
| `src/board-model/test/dense-layout.test.ts` | 15 |
| `src/board-model/test/mcp-gaps.test.ts` | 23 |
| `src/board-model/test/board-image.test.ts` | 16 |
| `src/board-model/test/pivotal-columns.test.ts` | 11 |
| `src/board-model/test/badge-turn.test.ts` | 7 |
| `src/board-model/test/reactions.test.ts` | 13 |
| `src/board-model/test/reaction-pills.test.ts` | 10 |
| `src/board-model/test/format-guide.test.ts` | 25 |
| `src/board-model/test/poster.test.ts` | 10 |
| `src/board-model/test/report.test.ts` | 10 |
| `src/board-model/test/live-awareness.test.ts` | 5 |
| `src/board-model/test/voice-spot.test.ts` | 5 |
| `src/board-model/test/snapshots.test.ts` | 13 |
| `src/board-model/test/author-clip.test.ts` | 5 |
| `src/board-model/test/items.test.ts` | 13 |
| `src/board-model/test/items-export.test.ts` | 8 |
| `src/board-model/test/connector-styles.test.ts` | 8 |
| `src/board-model/test/connector-route.test.ts` | 9 |
| `src/board-model/test/layout.test.ts` | 6 |
| `src/board-model/test/tags.test.ts` | 10 |
| `src/board-model/test/mind-map.test.ts` | 9 |
| `src/board-model/test/board-search.test.ts` | 6 |
| `src/board-model/test/rich-content.test.ts` | 15 |
| Total | 665 |

`poster.test.ts` covers 0000195 (ADR-0208). The planner fits an area on one sheet or tiles it across pages that share a 10 mm strip. It refuses past 100 pages and warns when text prints under 2 mm. The cover holds the name, format, date, legend, and page map. Each tile draws from the shared renderer in Inter with no shadows, with crop marks, cut lines, and a footer. A tile draws only what reaches into it. Text measures with the Inter font file, as the server image does.

`report.test.ts` covers 0000196 (ADR-0208). The report lists the events per lane in time order and splits the flow at each pivotal event. It pairs each hotspot and opportunity with its event, open hotspots first. Vote results show only after the reveal, and reactions hide while the facilitator hides them. The Markdown holds every section and escapes sticky text. The CSV holds one row per sticky and defuses formulas.

`snapshots.test.ts` covers 0000198 (ADR-0210). A snapshot keeps the board, its lanes, connectors, and names, and never changes the live board. It leaves out the ballots of an unrevealed vote and the reactions while they hide. Names trim, and an automatic name names the step that ended. The diff lists added, removed, moved, and changed stickies, and a move under one board unit counts as none. The compare picture marks each change with its own colour, dash, and letter.

`live-awareness.test.ts` covers 0000206 (ADR-0209). The cursor and editing parsers keep a good shape, drop a bad one, and drop duplicate ids. The user parser counts code points. The earliest edit holds a sticky, the lower client id breaks a tie, and a claim older than 12 s holds nothing.

`voice-spot.test.ts` covers 0000219 (ADR-0218). A voice spot rounds to whole units and degrees, and a bad shape goes. A full name with `@`, a control character, or no letter goes. Runs of spaces close up, and a long name stops at 64 code points (ADR-0239).

`reactions.test.ts` covers 0000204 (ADR-0206). A person toggles each of the seven reactions once per sticky, under their own subject. The check refuses a bad entry, and the tally counts live stickies only, most first. The canvas file leaves reactions out. The hide rule holds only while the setting holds and a vote is open. `reaction-pills.test.ts` checks the pill row: right-aligned against the pins, turned and inside a diamond, and folded into "+N". It also checks the pills in board images, the `reactions` include part, and the vector marks.

`format-guide.test.ts` covers 0000205 (ADR-0207). Each format has a short list of steps with unique ids, and Big Picture reuses the workshop steps. The grammar uses only kinds of its format. Each step check and each hint counts from board data, pairing stickies by distance, connector, or event link. A label never counts as outside a format. An owner's tick marks a step done, and the workshop check refuses a bad tick list. Once every step counts as done, the guide names the next format.

`badge-turn.test.ts` covers 0000203 (ADR-0205). The author's name and the pin avatars sit along the bottom edge of the shape's own frame. On a hotspot or opportunity they turn by 45 degrees and stay inside the diamond, and an upright sticky keeps them where they were. An agent's line reads "Agent: " and the token name, and keeps the prefix when it clips. `board-image.test.ts` checks the turned name, the missing spark, and the aggregate's pale teal and edge in the image.

`pivotal-columns.test.ts` covers 0000202 (ADR-0204). An agent batch and Tidy up stack a pivotal event's stickies in its own column, as on the live board case of 38 events. The next event starts after that column, and a second tidy writes nothing. A link to a pivotal event holds only in its own drawn width. `agent-batch-v2.test.ts`, `arrange.test.ts`, `dense-layout.test.ts`, and `mcp-gaps.test.ts` now expect no clear column.

`board-image.test.ts` covers the shared renderer of ADR-0203. It checks the layer order, the dashed pivotal lines, and the fitted and turned text. It also checks every area, bad input, and the PNG text chunks.

`mcp-gaps.test.ts` covers 0000192 (ADR-0202). A batch sticky keeps its event link through the schema, export, import, and Tidy up. Batch and tidy terms go below the flow. A pivotal event takes a free column across lanes. A tidy and a pivotal event record their moves, and one undo puts them back. `agent-batch.test.ts` now expects a term in its own row below the loose row.

## Cases: phases.test.ts (0000010 REQ-001)

| Case | Covers |
|------|--------|
| Constants | `PHASES`, `PHASE_LABELS`, `DEFAULT_PHASE`, and `CANVAS_ROOT` hold their values. `PHASE_KINDS` lists 8, 11, and 12 kinds in `STICKY_KINDS` order. `isPhase` accepts only the three ids. |
| AC-1 | A new canvas and a 0.9.0 canvas with 3 stickies read `big-picture`. Neither gains a `canvas` root, and the 0.9.0 state stays byte for byte. |
| `setPhase` | It writes in one update, writes nothing for the stored phase, throws `RangeError` for "storming" with no write, and syncs to a second document |
| AC-3 | `checkRoots` allows `stickies` and `canvas` and refuses `notes`. The check refuses "storming", a `colour` key, a forged phase through `applyUpdate`, and a `canvas` root of another type. It skips `canvas` when the roots omit it. |

## Cases: sticky-note.test.ts (0000010 REQ-003)

| Case | Covers |
|------|--------|
| Sticky operations | `addSticky` stores a non-empty note and no key for "". `updateSticky` sets a note, and "" deletes the key. Notes over 500 characters throw `RangeError`. `listStickies` drops a note that is not a non-empty string. |
| AC-2 | `checkStickyValue` passes a 500-character note and refuses 501 characters and a number. A note `<b>x</b>` passes as plain data. |
| REST parsers | `parseStickyInput` and `parseStickyPatch` accept a note and "" and refuse a long or non-string note |
| AC-3 | Export writes version 2, the phase, and each note. Import into a new canvas restores both stickies, the note, and the phase. A version 1 file imports with no note and no `canvas` root. A version 3 file fails. A bad note or phase fails. The phase lands in the first import update. |

## Cases: schema.test.ts (0000007 REQ-004, REQ-002)

| Case | Covers |
|------|--------|
| `checkStickyValue` passes | A valid map, each of the eight kinds, a map with no kind, text of 500 characters, and `createdAt` of 0. A map with an extra field fails. |
| `checkStickyValue` refuses | Text over 500 characters or not a string, a non-finite `x` or `y`, an unknown kind, an id that differs from its key, a key that is not a UUID, a bad `createdAt`, and a value that is not a map |
| `checkChangedStickies` | It reads only the given keys, passes a deleted key, and refuses an extra root, also one that arrives through `applyUpdate`. It allows a `canvas` root and refuses a bad phase or an extra `canvas` key. |
| `parseStickyInput` | It accepts text, x, y, and kind, and refuses a non-object, an extra key, and a bad field |
| `parseStickyPatch` | It accepts any non-empty subset, and refuses an empty body, an extra key, and a bad field |
| Range (0000064) | Both parsers refuse a coordinate past `MAX_COORDINATE`. `checkStickyValue` still passes a stored far sticky (ADR-0080). |
| Multi-value items (0000111) | `checkStickyValue` refuses a field whose item holds several values in `ContentAny` or `ContentString`. `checkChangedStickies` refuses such a stickies entry or `canvas` key. A `Y.Map.set` value passes (ADR-0127). |
| List content (0000113) | `checkStickyValue` refuses a sticky map whose list part holds a live `ContentString`, `ContentAny`, or `ContentBinary` item. A deleted list item passes (ADR-0129). |
| 0000091 REQ-001 | `parseStickyInput` and `parseStickyPatch` refuse a lone surrogate in text or a note. A surrogate pair stays valid (ADR-0107). |

## Cases: board-model.test.ts

| Case | Covers |
|------|--------|
| AC-1 | A new document lists no stickies |
| AC-2 | Adding "Order placed" at (10, 20) lists one sticky with a UUID id |
| AC-3 | Two documents converge when each applies the other's updates in reverse order |
| Validation | Text of 501 characters throws `RangeError` and writes nothing. Text of 500 characters passes. |
| Validation | Coordinates that are not finite throw `RangeError` and write nothing |
| Range (0000064) | A coordinate past `MAX_COORDINATE` throws `RangeError` on add and update and writes nothing. The edge passes (ADR-0080). |
| Ordering | `listStickies` sorts by `createdAt`, then by id |
| REQ-001 AC-1 (0000143) | 200 stickies made in one millisecond list in the order someone made them. `nextCreatedAt` passes each earlier time, and follows a clock that moved back (ADR-0160). |

## Cases: sticky-kinds.test.ts (REQ-001)

| Case | Covers |
|------|--------|
| Kinds | `STICKY_KINDS` lists the thirteen ids in legend order, with `label` and then `glossary` last |
| AC-1 | An old sticky with no kind reads `domain-event`. A new "Place order" reads `command`. |
| Default | `addSticky` with no kind writes `domain-event` |
| AC-2 | An update of kind and x writes only those fields, in one update |
| AC-2 | An update with unchanged values writes nothing |
| AC-2 | An update with the kind "note" throws `RangeError` and writes nothing |
| Validation | `updateSticky` rejects long text and coordinates that are not finite, with no write |
| Validation | `addSticky` rejects an unknown kind, with no write |
| Unknown id | `updateSticky` returns `false` and writes nothing |
| Delete | `deleteSticky` removes the sticky and returns `true`, then `false` |
| AC-3 | A delete wins over a concurrent text edit in both documents |

## Cases: canvas-json.test.ts (REQ-003 and REQ-004)

| Case | Covers |
|------|--------|
| REQ-003 AC-1 | Export lists stickies in `listStickies` order, with exactly six keys each |
| REQ-003 AC-2 | The header holds the format, version 2, the canvas id, and an ISO timestamp |
| REQ-003 AC-3 | An empty canvas exports an empty list |
| Export purity | Export writes nothing, and the timestamp defaults to the current time |
| Serialise | 2-space indent, a trailing newline, and a round trip through parse |
| Range (0000064) | A sticky at x 1e9 fails with "invalid coordinates". A sticky at the edge parses (ADR-0080). |
| Round trip (0000066) | An export clamps a stored sticky at x 2e8 and y -3e8 to the edge. The document keeps the stored values, and the file imports in full (ADR-0082). |
| Canvas cap (0000135) | `test/canvas-cap.test.ts`: a canvas of 20,000 stickies refuses an add and an import. An edit passes, and a delete makes room (ADR-0151). |
| Parse limits | Text over 5 MB fails. Exactly 10,000 stickies pass. An export of 10,001 stickies imports again into an empty canvas (0000096, ADR-0112). |
| Chat line break (0000106) | `test/chat.test.ts`: CRLF and a lone CR each become a line feed. A CRLF counts as one code point toward the 500 cap. NEL (U+0085) fails (ADR-0122). |
| Parse header | Invalid JSON, a wrong format, version 3, a bad `exportedAt`, and a bad `stickies` value fail |
| Parse sticky | A bad entry, id, duplicate id, kind, text, coordinate, or `createdAt` fails. An upper-case UUID passes. |
| Parse output | Extra keys drop, the result is a fresh object, and no document changes |
| REQ-004 AC-1 | Import adds absent stickies and keeps each id and `createdAt` |
| REQ-004 skip | Import keeps an edited sticky that has the same id |
| REQ-004 AC-2 | A repeat import adds 0 |
| REQ-004 merge | Import merges into a canvas that holds other stickies. A worst-case file of 10,000 stickies emits 40 updates, each under 1 MiB. |
| REQ-004 sync | Imported stickies reach a second document |
| 0000061 REQ-001 | An upper-case id parses and imports in lower case. Two cases of one id in a file fail as a duplicate. A stored upper-case key makes the import skip the lower-case id (ADR-0077). |
| 0000088 REQ-001 | A case-variant pair exports its first sticky only, and the file imports again. Ids that differ beyond case all export (ADR-0104). |
| 0000091 REQ-001 | A lone surrogate in text or a note fails the file. An emoji in text and in a note parses (ADR-0107). |

## Cases: convergence.test.ts (REQ-004 of 0000006)

| Case | Covers |
|------|--------|
| AC-1 | For each of 100 fixed seeds, 5 documents apply 1,000 random adds, edits, moves, and deletes. Each update reaches the other documents in random order, with 10% dropped and 10% delivered twice. A state-vector exchange between every pair follows. Every `listStickies` output, sorted by id, is equal. |
| AC-2 | The final ids hold no duplicate and equal the ids added minus the ids deleted on any document |
| AC-3 | The seed list is fixed, so CI runs the same cases each time. The test title and each failure message name the seed. |

The seeded generator lives in the test file, so the test adds no dependency. To replay a seed, run `pnpm --filter @event-storming/board-model exec vitest run test/convergence.test.ts -t "seed {n} "`.

## Cases: canvas-name.test.ts (0000165 REQ-001)

A canvas with no name reads `Untitled canvas` and writes no root. A name holds 1 to 80 code points with no space at either end, and no control, separator, bidi, or lone surrogate character. The document check refuses a bad name. Export writes the name only when the canvas holds one, the parser trims it, and import names only a canvas with no name (ADR-0181).

## Cases: guided-content.test.ts (0000176 REQ-001)

| Case | Covers |
|------|--------|
| AC-1 | `glossary` comes after `label` in `STICKY_KINDS`. Every phase palette offers it, and a glossary sticky passes the schema check. |
| AC-2 | `addSticky` and `updateSticky` add, read, and clear the `rephrase` flag. The schema check accepts only `true`. The REST bodies take a boolean only. Export and import keep the flag. |
| AC-3 | `BOARD_TEMPLATES` lists Blank, Big Picture, and Big Picture remote. Blank writes nothing. Big Picture writes pivotal milestones, lanes, and a definitions frame in one transaction. Big Picture remote adds a braindump frame, one frame per section, and the recipe label. Every template passes the update check. An unknown id throws a `RangeError` and writes nothing. `milestonesOnly` writes the milestones alone (ADR-0193). |
| AC-4 | `wrapUpChecks` counts events against 100 to 200, hotspots, and external systems. `setAskedMissing` writes the `askedMissing` key in the workshop root (ADR-0193). |

## Cases: agent-batch.test.ts (0000183 REQ-001)

| Case | Covers |
|------|--------|
| AC-1 | The schema check passes a `batch` UUID and refuses anything else. The REST sticky body refuses the field, and `exportCanvas` leaves it out (ADR-0194). |
| AC-2 | `parseStickyBatch` reads stickies with an optional `event` link and a layout. It defaults to `timeline` and needs `x` and `y` with layout `none`. It refuses an empty list, 201 stickies, an unknown key, and a bad event link. |
| AC-3 | `layoutTimeline` places events left to right in the given order, after the rightmost event on the board. Hotspots and opportunities sit above their event and other kinds below. Unlinked stickies run in a row below the timeline, and a given `x` and `y` stay. |
| AC-4 | `addStickyBatch` writes every sticky in one transaction with the author and the batch. A batch past the canvas cap writes nothing. `undoBatch` deletes the batch and its connectors in one transaction. |

## Cases: agent-batch-v2.test.ts (0000191 REQ-001)

| Case | Covers |
|------|--------|
| AC-1 | The batch body reads stickies with a key and a lane, plus lanes, frames, and connectors. It takes connectors alone. It refuses an empty batch, a repeated or bad key, an unknown field, an unknown connector end, and a frame around an unknown key. It takes the deprecated `pivotalLabel` only on a domain event, marks the event pivotal, and keeps no text (ADR-0198). It caps lanes, frames, and connectors. |
| AC-2 | `applyStickyBatch` writes every object in one transaction with the batch id and gives back the keys. It places a sticky in a lane already on the board by name. An unknown lane name or sticky id writes nothing. |
| AC-3 to AC-5 | `layoutBatch` gives each lane its own row and keeps one time order across lanes. People and systems sit above their event, and problems and chances below. A pivotal event's stickies stack in its own column (ADR-0204). Neighbours overlap by an edge at most (ADR-0200), and new lanes start below the lanes already on the board. |
| AC-6 | `undoBatch` deletes the stickies, lanes, frames, and connectors of the batch in one transaction. `listAgentBatches` lists each batch newest first with its author and counts. The model has no keep step, and the batch and author marks pass the lane, frame, and connector checks. |

## Cases: formats-pivotal.test.ts (0000193 REQ-001 and REQ-002)

| Case | Covers |
|------|--------|
| REQ-001 AC-1 | The model names the three workshop formats with labels and kinds. The old phase names are the same objects (ADR-0198). |
| REQ-001 AC-2 | `setFormat` stores the format under the old `phase` key, and `formatOf` reads a board stored before ADR-0198. |
| REQ-001 AC-3 | Export writes `workshopFormat` and no `phase`. Import reads either key and refuses an unknown format. |
| REQ-002 AC-1 | No sticky read or export holds `pivotalLabel`, even when the board stores an old one. |
| REQ-002 AC-2 | A REST body or batch sticky with `pivotalLabel` lands pivotal and stores no label. |
| REQ-002 AC-3 | An old label passes the schema check. Any write to the pivotal flag deletes it in one transaction. `setPivotalLabel` no longer exists. |

## Cases: arrange.test.ts (0000191 REQ-007)

| Case | Covers |
|------|--------|
| AC-1 | `planArrangement` knows the drawn size of every kind from `STICKY_SIZES`. Events run left to right in x order on one row per lane, with one time order across lanes. Lanes fit their rows. Linked stickies attach through a connector, then to the nearest event in their lane. Labels and terms far from any event go in a loose row. A pivotal event's stickies stack in its own column (ADR-0204). Seeded messy boards end with no overlaps, pivotal events at their drawn size included. |
| AC-2 | Each frame grows to fit the stickies it held, with padding, and keeps its name. |
| AC-3 | `arrangeBoard` writes the whole tidy in one transaction and answers what changed. A tidy or empty board gets no write. The count covers only objects whose values changed, and the plan stays the same in any object order. |

## Cases: dense-layout.test.ts (0000200)

| Case | Covers |
|------|--------|
| Spacing numbers | The gaps, offsets, padding, and the 208 by 130 pivotal size hold their ADR-0200 values, and the vertical offset stays under the lane padding. |
| REQ-001 | Each event steps by its column's widest sticky plus 8, a pivotal event by its drawn width. Stacks step by each sticky's height plus 8. A pivotal event's stickies stack in its own column. Lanes get 16 of padding, stacked lanes 8 apart, and frames 16 of room. |
| REQ-002 | `seededOffset` stays within 12 across and 10 down, in whole pixels. The same seed gives the same wall, and another seed another. `applyStickyBatch` seeds with the batch id. Neighbours overlap by an edge at most, a wall of 15 events stays dense, and a given place stays. |
| REQ-003 | Tidy up steps by width plus 16 with no offsets, leaves no overlap on an agent wall, and a second tidy writes nothing. |

## Gaps

- No unit test covers empty text. `addSticky` accepts it.
- The `sync-server` integration tests and the end-to-end suite exercise this package through real providers.
- The convergence test runs in memory. `sync-server/test/offline.test.ts` covers the merge rules through a real server and a cut link.
