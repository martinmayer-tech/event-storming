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
| Unit | 366 |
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
| `src/board-model/test/voice.test.ts` | 4 |
| `src/board-model/test/canvas-cap.test.ts` | 4 |
| `src/board-model/test/canvas-name.test.ts` | 10 |
| `src/board-model/test/book-notation.test.ts` | 4 |
| `src/board-model/test/board-objects.test.ts` | 19 |
| `src/board-model/test/workshop.test.ts` | 25 |
| `src/board-model/test/guided-content.test.ts` | 16 |
| `src/board-model/test/agent-batch.test.ts` | 14 |
| Total | 366 |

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
| AC-4 | `addStickyBatch` writes every sticky in one transaction with the author and the batch. A batch past the canvas cap writes nothing. `keepBatch` clears the marks, and `undoBatch` deletes the batch and its connectors, each in one transaction. |

## Gaps

- No unit test covers empty text. `addSticky` accepts it.
- The `sync-server` integration tests and the end-to-end suite exercise this package through real providers.
- The convergence test runs in memory. `sync-server/test/offline.test.ts` covers the merge rules through a real server and a cut link.
