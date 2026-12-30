---
title: "Interface Contract: Board Model"
summary: "The exports of the board model package."
status: "active"
version: "0.16.9"
---
# Interface Contract - Board Model

**Component:** board-model
**Package:** `@event-storming/board-model`
**Entry:** `src/index.ts`, consumed as TypeScript source with no build step

## Exports

| Export | Kind | Contract |
|--------|------|----------|
| `MAX_STICKY_TEXT_LENGTH` | constant | `500` |
| `MAX_STICKY_NOTE_LENGTH` | constant | `500`, the longest technology note (ADR-0024) |
| `MAX_COORDINATE` | constant | `1e8`, the largest absolute `x` or `y` of a new or moved sticky (ADR-0080) |
| `MAX_CANVAS_STICKIES` | constant | `20000`, the most stickies on one canvas (ADR-0151) |
| `exceedsCanvasCap(doc, adding?)` | function | True when `adding` more stickies, 1 by default, would pass the cap |
| `CanvasFullError` | class | Extends `Error`. `addSticky` and `importCanvas` throw it before any write. |
| `isStickyCoordinate(value)` | function | True for a finite number within `MAX_COORDINATE` either way |
| `STICKY_KINDS` | constant | The thirteen kind ids in legend order (ADR-0006) |
| `DEFAULT_STICKY_KIND` | constant | `"domain-event"` |
| `StickyKind` | type | One id from `STICKY_KINDS` |
| `StickyInput` | type | `{ text: string; kind?: StickyKind; note?: string; x: number; y: number }` |
| `StickyPatch` | type | `{ text?: string; kind?: StickyKind; note?: string; x?: number; y?: number }` |
| `Sticky` | type | `{ id: string; kind: StickyKind; text: string; x: number; y: number; createdAt: number; note?: string }` |
| `isStickyKind(value)` | function | Returns `true` when `value` is one of `STICKY_KINDS` |
| `FORMATS` | constant | `["big-picture", "process-modelling", "software-design"]`, the workshop formats in method order (ADR-0024, ADR-0198) |
| `Format` | type | One id from `FORMATS` |
| `FORMAT_LABELS` | constant | Maps each format to "Big Picture", "Process Modelling", or "Software Design" |
| `FORMAT_KINDS` | constant | Maps each format to the kinds it offers, in `STICKY_KINDS` order |
| `DEFAULT_FORMAT` | constant | `"big-picture"` |
| `PHASES`, `Phase`, `PHASE_LABELS`, `PHASE_KINDS`, `DEFAULT_PHASE`, `isPhase`, `phaseOf`, `setPhase` | deprecated aliases | The same objects as the format names, kept for older callers (ADR-0198) |
| `CANVAS_ROOT` | constant | `"canvas"`, the Yjs root that holds the format under the key `phase` |
| `isFormat(value)` | function | Returns `true` when `value` is one of `FORMATS` |
| `formatOf(doc)` | function | Returns the workshop format. A missing root, key, or bad value reads as `big-picture`. Never creates the root. |
| `setFormat(doc, format)` | function | Writes the format under the key `phase` in one transaction. Writes nothing when the stored format matches. Throws `RangeError` for an unknown format. |
| `addSticky(doc, input)` | function | Writes one sticky to `doc` and returns it |
| `nextCreatedAt(now)` | function | Returns a creation time after every earlier one of the process, at most 10 s ahead of `now` (ADR-0160) |
| `updateSticky(doc, id, patch)` | function | Writes the changed fields of one sticky. Returns `false` for an unknown id. |
| `deleteSticky(doc, id)` | function | Removes one sticky. Returns `false` for an unknown id. |
| `listStickies(doc)` | function | Returns every sticky in `doc`, sorted |
| `CANVAS_FORMAT` | constant | `"eventstorming-canvas"` |
| `CANVAS_FORMAT_VERSION` | constant | `2`, the version export writes |
| `MAX_CANVAS_FILE_CHARS` | constant | `5242880` (5 MB), the only size bound on a file (ADR-0112). The canvas cap applies at import. |
| `CanvasJson` | type | `{ format; version: 1 \| 2; workshopFormat?: Format; canvasId: string; exportedAt: string; stickies: Sticky[] }` |
| `CanvasJsonError` | class | Extends `Error`. The name is `CanvasJsonError` and the message holds a short reason. |
| `exportCanvas(doc, canvasId, now?)` | function | Returns a `CanvasJson` for `doc`. `now` defaults to the current time. |
| `serialiseCanvas(data)` | function | Returns the JSON text with a 2-space indent and a trailing newline |
| `parseCanvasJson(text)` | function | Validates a whole file and returns a fresh `CanvasJson`. Refuses text or a note with a lone surrogate (ADR-0107). Throws `CanvasJsonError`. |
| `importCanvas(doc, data)` | function | Merges stickies into `doc` and sets the workshop format when `data` names one. Returns `{ added, skipped }`. |
| `STICKIES_ROOT` | constant | `"stickies"`, the root that holds the stickies |
| `checkStickyValue(key, value)` | function | Checks one sticky map against its key. Returns null for a pass, or a short reason. |
| `checkRoots(doc, roots?)` | function | Refuses any root name other than `stickies`, `canvas`, the board object roots of ADR-0190, and the workshop roots of ADR-0191. Reads every root of `doc` by default. |
| `checkCanvasRoot(doc)` | function | Refuses a `canvas` root that is not a map, holds a key other than `phase` and `name`, or holds a format outside `FORMATS`. A document with no `canvas` root passes. |
| `checkChangedStickies(doc, keys, roots?)` | function | Checks the roots, then the `canvas` root when the roots name it, then only the given sticky keys. A key the map no longer holds passes. Returns the first reason, or null. |
| `hasLoneSurrogate(text)` | function | True when `text` holds a surrogate code unit without its pair. Yjs would store it as U+FFFD (ADR-0107). |
| `StickyInputError` | class | Extends `Error`. Its `reason` names the broken rule. The sync server maps it to 400 `invalid-sticky`. |
| `parseStickyInput(body)` | function | Parses a REST create body: `text`, `x`, `y`, an optional `kind`, an optional `note`, and the optional booleans in `FLAG_FIELDS`, with no other key. Refuses an `x` or `y` past `MAX_COORDINATE`. Refuses text or a note with a lone surrogate (ADR-0107). Throws `StickyInputError`. |
| `LANES_ROOT`, `FRAMES_ROOT`, `CONNECTORS_ROOT` | constant | `"lanes"`, `"frames"`, and `"connectors"`, the roots of ADR-0190 |
| `MAX_CANVAS_LANES`, `MAX_CANVAS_FRAMES`, `MAX_CANVAS_CONNECTORS` | constant | `50`, `500`, and `20000` |
| `MIN_OBJECT_SIZE`, `MAX_OBJECT_SIZE` | constant | `40` and `100000`, the size range of a lane height and a frame side |
| `DEFAULT_LANE_HEIGHT`, `DEFAULT_FRAME_WIDTH`, `DEFAULT_FRAME_HEIGHT` | constant | `240`, `640`, and `400` |
| `Lane`, `Frame`, `Connector` | type | `{ id; name; y; height; createdAt }`, `{ id; name; x; y; width; height; createdAt }`, and `{ id; from; to; createdAt }` |
| `addLane`, `updateLane`, `deleteLane`, `listLanes` | function | Write, change, remove, and list lanes. The list runs top to bottom. |
| `addFrame`, `updateFrame`, `deleteFrame`, `listFrames` | function | Write, change, remove, and list frames. The list runs by creation time. |
| `addConnector`, `deleteConnector`, `deleteConnectorsOf`, `listConnectors`, `connectorBetween` | function | Join two stickies, remove one connector or every connector at a sticky, list connectors with both ends held, and find the connector of a pair either way round. `addConnector` throws `RangeError` for a sticky joined to itself or one the canvas does not hold. |
| `BoardObjectsFullError` | class | Extends `Error`. An add or an import past a cap throws it before any write. |
| `checkObjectValue(root, key, value)`, `checkChangedObjects(doc, root, keys)` | function | Check one lane, frame, or connector map, or the changed keys of one root. Return null for a pass, or a short reason. |
| `parseLaneInput`, `parseLanePatch`, `parseFrameInput`, `parseFramePatch`, `parseConnectorInput` | function | Parse REST bodies for the lane, frame, and connector routes. Throw `StickyInputError`. |
| `WORKSHOP_ROOT`, `VOTES_ROOT`, `PINS_ROOT`, `PEOPLE_ROOT`, `REACTIONS_ROOT`, `WORKSHOP_ROOTS` | constant | `"workshop"`, `"votes"`, `"pins"`, and `"people"`, the roots of ADR-0191, `"reactions"` of ADR-0206, and the list of all five |
| `WORKSHOP_STEPS`, `PROBLEMS_STEP` | constant | The nine Big Picture steps in order, each with an `id`, a `name`, and a hint in our own words. `PROBLEMS_STEP` is `"problems-opportunities"`. |
| `DEFAULT_VOTES_EACH`, `MAX_VOTES_EACH`, `MAX_PINS_EACH`, `MAX_TIMER_SECONDS`, `MAX_SUBJECT_LENGTH`, `MAX_CANVAS_PEOPLE` | constant | `2`, `10`, `100`, `7200`, `200`, and `1000` |
| `VOTABLE_KINDS` | constant | `hotspot` and `opportunity`, the kinds that take votes |
| `WorkshopState`, `VoteResult`, `WorkshopProgress` | type | `{ step; timer; holdHotspots; narrator; vote; askedMissing }`, `{ id; kind; text; votes }`, and `{ events; validated; hotspots; resolved; open }` |
| `readWorkshop(doc)`, `hotspotsHeld(state)` | function | Read the workshop root, with a default for each missing or bad key. `hotspotsHeld` holds while the hold is on and the step comes before `PROBLEMS_STEP`. |
| `setStep`, `startTimer`, `extendTimer`, `stopTimer`, `setHoldHotspots`, `setAskedMissing`, `setNarrator` | function | Write the facilitator state. Each throws `RangeError` for a value outside its rule and writes nothing for no change. |
| `startVote`, `revealVote`, `endVote` | function | Start a vote with empty ballots, show it, or end it and clear the ballots |
| `castVote`, `retractVote`, `ballotOf`, `voterCount`, `voteCounts`, `tallyVotes` | function | Cast or take back one vote, read a ballot, count voters and votes, and rank the voted hotspots and opportunities. `castVote` throws `RangeError` with no open vote, no vote left, or a sticky that takes no votes. |
| `workshopProgress(doc)` | function | Counts domain events, validated events, hotspots, resolved hotspots, and open hotspots |
| `togglePin`, `pinsOf`, `pinnersOf` | function | Pin or unpin a sticky for a subject, read a subject's pins, and list who pinned each live sticky |
| `REACTIONS`, `ReactionId`, `MAX_REACTED_EACH`, `isReactionId`, `reactionOf` | constant, type, function | The seven reactions in picker order, each with an `id`, an `emoji`, and a `name`. A person reacts to at most `500` stickies (ADR-0206). |
| `toggleReaction`, `personReactions`, `reactionsOf`, `allReactions` | function | Give or take back one reaction for a subject, and read one person's or every person's reactions. `toggleReaction` throws `RangeError` for a bad subject, an unknown reaction, or a person past the cap. |
| `tallyReactions`, `reactionTally`, `reactionCounts`, `reactionsReason` | function | Count each live sticky's reactions, most first, then in picker order. `reactionCounts` maps each emoji to its count and stays empty while the reactions hide. `reactionsReason` checks one person's entry. |
| `setHideReactions`, `reactionsHidden` | function | The owner's hide setting, and the rule that hides the reactions while the setting holds and a vote is open (ADR-0206) |
| `BIG_PICTURE_GUIDE_STEPS`, `PROCESS_STEPS`, `DESIGN_STEPS`, `GUIDE_STEP_IDS`, `GuideStepId`, `isGuideStepId`, `isGuideDoneList`, `setGuideStepDone` | constant, type, function | The steps of the three format guides, and the owner's ticks in the `guideDone` workshop key. `setGuideStepDone` throws `RangeError` for an unknown step (ADR-0207). |
| `formatSteps`, `FORMAT_GRAMMAR`, `FORMAT_GRAMMAR_TEXT`, `grammarLine`, `kindInFormat`, `nextFormat` | constant, function | Each format's steps, its grammar as groups of kinds and as a sentence, the kind-in-format rule (a label fits every format), and the next format in method order (ADR-0207) |
| `buildFormatGuide`, `formatGuideOf`, `FormatGuide`, `GuideInput`, `GuideHint`, `GuideStepState`, `GUIDE_FIRST_EVENTS`, `GUIDE_NEAR_RADIUS` | function, type, constant | Build the guide of a format from board data, or of a document's current format: each step met, ticked, and done, the hints with counts, the stickies outside the format, and the next format once every step is done. Never changes the board (ADR-0207). |
| `setPersonName`, `peopleOf` | function | Record a subject's display name, and read every recorded name. Only the sync server calls `setPersonName`. |
| `isSubject`, `isWorkshopStep`, `isVotesEach`, `isTimerSeconds` | function | Value checks. A subject holds 1 to 200 characters with no control or bidi control character. |
| `checkChangedWorkshop(doc, root, keys)` | function | Checks the changed keys of one workshop root. Returns null for a pass, or a short reason. Who may change a key is a sync server rule. |
| `FLAG_FIELDS` | constant | The true-or-absent sticky flags: `pivotal`, `validated`, `resolved`, and `rephrase` (ADR-0193) |
| `WRAP_UP_EVENTS_MIN`, `WRAP_UP_EVENTS_MAX` | constant | `100` and `200`, the event range the wrap-up check expects of a two-hour Big Picture session (ADR-0193) |
| `WrapUpChecks` | type | `{ events; eventsMet; hotspots; hotspotsMet; systems; systemsMet; askedMissing }` |
| `wrapUpChecks(doc)` | function | Counts domain events, hotspots, and external systems, and reads the `askedMissing` tick. Events meet the check from 100 to 200, and hotspots and systems at 1 or more. |
| `BOARD_TEMPLATES` | constant | The board templates `blank`, `big-picture`, and `big-picture-remote`, each with an `id`, a `name`, a `description`, a `format`, and its `stickies`, `lanes`, and `frames` (ADR-0193) |
| `BoardTemplate`, `TemplateSticky`, `TemplateLane`, `TemplateFrame`, `ApplyTemplateOptions` | type | The template data, and `{ milestonesOnly? }` |
| `boardTemplate(id)` | function | Returns the template of an id, or `undefined` |
| `applyTemplate(doc, id, options?)` | function | Writes a template's format, lanes, frames, and stickies in one transaction. `milestonesOnly` writes the pivotal milestones alone and leaves the format. Throws `RangeError` for an unknown id, and `CanvasFullError` or `BoardObjectsFullError` past a cap, with no write. It never checks that the board is empty. |
| `parseStickyPatch(body)` | function | Parses a REST patch body: a non-empty subset of `text`, `kind`, `note`, `x`, `y`, and the booleans in `FLAG_FIELDS`, with no other key. A `note` of "" clears the note. Refuses an `x` or `y` past `MAX_COORDINATE`. Throws `StickyInputError`. |
| `MAX_BATCH_STICKIES`, `MAX_BATCH_LANES`, `MAX_BATCH_FRAMES`, `MAX_BATCH_CONNECTORS` | constant | `200`, `20`, `50`, and `400`, the most of each object one agent batch adds (ADR-0194, ADR-0197) |
| `BATCH_GAP`, `TIDY_GAP`, `BATCH_LANE_PADDING`, `BATCH_LANE_GAP`, `BATCH_FRAME_PADDING` | constant | `8`, `16`, `16`, `8`, and `16`, the gaps and padding of the batch layout and of **Tidy up** (ADR-0200) |
| `BATCH_JITTER_X`, `BATCH_JITTER_Y` | constant | `12` and `10`, the largest seeded offset across and down that a batch gives a sticky (ADR-0200) |
| `seededOffset(seed, index)` | function | The whole-pixel offset `{ dx, dy }` of one batch sticky, from the seed and its index. The same pair always gives the same offset (ADR-0200). |
| `PIVOTAL_SIZE`, `stickySize(sticky)` | constant, function | `208` by `130`, the drawn size of a pivotal domain event. `stickySize` gives a sticky's drawn size from its kind and its pivotal mark (ADR-0200). |
| `BatchLayout`, `BatchItem`, `BatchLane`, `BatchFrame`, `BatchConnector`, `StickyBatch`, `BatchResult` | type | `"timeline" \| "none"`. A batch sticky takes an optional `event` index, `key`, `lane`, `x`, and `y`. A lane takes a `key`, a `name`, and an optional `y` and `height`. A frame takes a `name` and either a place or `around`, a list of sticky keys. A connector joins two ends, each a sticky key of the batch or a sticky id on the board. `StickyBatch` is `{ layout; stickies; lanes; frames; connectors }`. `BatchResult` gives back each written object with its key. |
| `BatchInputError` | class | Extends `RangeError`. Its `reason` names the broken rule. The sync server maps it to 400 `invalid-batch`. |
| `parseStickyBatch(body)` | function | Parses `{ stickies?, lanes?, frames?, connectors?, layout? }` with at least one object, up to the batch caps. Keys are unique and hold 1 to 64 letters, digits, `.`, `:`, `-`, or `_`. The deprecated `pivotalLabel` goes only on a domain event and marks it pivotal (ADR-0198). The layout defaults to `timeline`. Throws `BatchInputError` (ADR-0197). |
| `layoutBatch(existing, batch, { seed }?)` | function | Returns an `{ x, y }` for each sticky and a `{ y, height }` for each lane. Events take one column each after the rightmost event on the board, so time runs left to right across every lane. Each column is as wide as its widest sticky plus `BATCH_GAP`. Each lane is a row, with people and systems above their event and other linked kinds below, each by its height plus `BATCH_GAP`. A pivotal event's stickies stack in its own column too (ADR-0204). New lanes fit their stickies and stack below those on the board, and a given `x` and `y` stay. With a seed, every other sticky moves by its `seededOffset` (ADR-0197, ADR-0200). |
| `layoutTimeline(existing, items)` | function | The sticky layout of ADR-0194, which `layoutBatch` now serves |
| `applyStickyBatch(doc, batch, { author, batch })` | function | Lays out a parsed batch, seeded with the batch id, and writes every sticky, lane, frame, and connector in one transaction, each with the author and the batch id. Returns a `BatchResult`. An unknown lane or connector end throws `BatchInputError`, and a cap throws `CanvasFullError` or `BoardObjectsFullError`, with no write (ADR-0197). |
| `addStickyBatch(doc, placed, { author, batch })` | function | Writes placed stickies through `applyStickyBatch` with layout `none`, and returns them |
| `AgentBatchInfo`, `listAgentBatches(doc)` | type, function | Lists each agent batch newest first, with its `author`, its `newest` creation time, its counts of stickies, lanes, frames, and connectors, its `moved` counts of stickies, lanes, and frames, and its `stickyIds` (ADR-0197, ADR-0202) |
| `batchesOf(doc)` | function | Maps each batch id to its sticky ids, in creation order |
| `undoBatch(doc, batch)` | function | Puts back what the batch moved, then deletes its stickies, lanes, frames, and connectors, and every connector at its stickies, in one transaction. Returns how many objects it touched (ADR-0197, ADR-0202). |
| `STICKY_SIZES` | constant | The drawn width and height of each kind in px. `canvas-web` draws the same sizes (ADR-0197). |
| `ArrangeInput`, `ArrangePlan`, `planArrangement(input)` | type, function | A pure plan for **Tidy up**. Events take one column each in x order across every lane, on a strict grid with `TIDY_GAP` between neighbours and no overlap (ADR-0200). Linked stickies join the event they share a connector with, else the nearest event of their lane. Frames fit the stickies they held. The plan holds the new place of each sticky, lane, and frame, and the same board in any order gives the same plan (ADR-0197). |
| `arrangeBoard(doc, marks?)` | function | Writes the plan in one transaction, only the values that change, and returns `{ moved, lanes, frames }`. A tidy board takes no write (ADR-0197). With `{ author, batch }` marks, it also records the moves under the batch and returns `batch` (ADR-0202). |
| `addPivotalEvent(doc, input, marks)`, `parsePivotalInput(body)`, `PivotalPlaceError` | function, function, class | Adds a pivotal event in a free column across lanes. Later stickies and frames move right in the same transaction, and the moves join the batch. Returns `{ sticky, moved }` (ADR-0202). |
| `MOVES_ROOT`, `recordMoves`, `restoreMoves`, `listMoveRecords`, `checkChangedMoves`, `MAX_MOVE_RECORDS` | constants, functions | The move records of a batch: the old and new place of each moved sticky, lane, and frame. The board keeps the newest 20 (ADR-0202). |
| `eventLinkHolds(sticky, event)` | function | True while a linked sticky still sits in its event's column, a pivotal event's included (ADR-0202, ADR-0204). |
| `isBatchId(value)` | function | True for a UUID string |

`STICKY_KINDS` holds `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `aggregate`, `hotspot`, `opportunity`, `value-created`, `value-destroyed`, `label`, and `glossary`. The book kinds come next, so every stored kind keeps its place (ADR-0188). The `label` of ADR-0190 follows them, and no format lists it. The `glossary` of ADR-0193 comes last, and every format lists it.

A sticky may hold `pivotal: true`. The model stores the flag only as `true`, and a patch of `false` deletes it. Only a domain event draws it (ADR-0190). The display names, fills, and sizes live in `canvas-web` (ADR-0006).

A sticky may also hold `author`, a subject, and the ticks `validated: true` and `resolved: true` (ADR-0191). The ticks follow the `pivotal` rule. `exportCanvas` writes the ticks and leaves the author out, and `importCanvas` reads the ticks back.

A sticky may also hold `rephrase: true`, a flag to reword the sticky (ADR-0193). It follows the `pivotal` rule, and the canvas file keeps it.

A sticky, lane, frame, or connector may also hold `batch`, the UUID of the agent batch that added it (ADR-0194, ADR-0197). The mark stays for good, since a batch lands as finished work with no keep step. `undoBatch` deletes every object of the batch. The schema check refuses a `batch` that is not a UUID, and `exportCanvas` leaves the field out. A batch sticky may also hold `event`, the id of the domain event the batch linked it to. The schema check refuses any other value, and export and import keep it (ADR-0202).

A pivotal event names no phase (ADR-0198). Boards from before ADR-0198 may store `pivotalLabel` on a sticky. The schema check still passes it, every reader drops it, and any write to `pivotal` deletes it. The REST bodies still take `pivotalLabel`. A string marks a domain event pivotal and keeps no text, and `null` changes nothing. Export writes no label, and import drops one.

`FORMAT_KINDS` holds these kinds (ADR-0024):

| Format | Kinds |
|-------|-------|
| `big-picture` | `domain-event`, `actor`, `external-system`, `hotspot`, `opportunity`, `value-created`, `value-destroyed`, `glossary` |
| `process-modelling` | `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `hotspot`, `opportunity`, `value-created`, `value-destroyed`, `glossary` |
| `software-design` | every kind but `label` |

The format guides the palette and legend only. No function refuses a kind because of the format.

## Board images

The `./image` subpath export holds the board renderer that the app and the server share (ADR-0203). It runs with no DOM, so Node and the browser both call it.

| Export | Kind | Contract |
|--------|------|----------|
| `renderBoardSvg(input, options, measures)` | function | Returns the SVG file of the board as a string, with its `width` and `height` in pixels |
| `buildBoardScene(input, options, measures)`, `boardSvgDocument(scene, size, view?)` | function | Build the parts of the picture once, then write one SVG file, or one strip of it with its own `view` |
| `imageArea(input, area)`, `imageSize(area, scale)` | function | The canvas rectangle an area covers, with a 40 px margin, and its size in pixels. An empty board covers 640 × 400. |
| `ImageAreaError` | class | Thrown for a frame, a lane, or stickies that the board lacks. `code` reads `frame-not-found`, `lane-not-found`, or `stickies-not-found`. |
| `BoardImageInput`, `BoardImageOptions`, `ImageArea`, `ImageInclude`, `ImageMeasures` | type | The board parts, the area (`board`, `frame`, `lane`, `stickies`, or `rect`), the parts to draw, and the two text measures |
| `DEFAULT_IMAGE_INCLUDE`, `IMAGE_SCALES`, `MAX_IMAGE_SCALE`, `IMAGE_MARGIN`, `LANE_GUTTER` | constant | Every part on but the grid, the scales 1, 2, and 4, and the margins |
| `assemblePng`, `insertPngText`, `readPngText`, `pngSize`, `boardImageText`, `filterRows`, `crc32` | function | Write a PNG from filtered rows and its deflated data, and read or add its `iTXt` text chunks: `Title`, `Creation Time`, and `Software` |
| `reactionRow`, `PillInput`, `ReactionPill`, `PILL_HEIGHT`, `PILL_COUNT_X`, `REACTION_MARKS` | function, type, constant | The emoji reaction pills on a sticky's bottom line: their widths, places, and turn, the "+N" fold, and the room left for the name. The scene and board images share it. `REACTION_MARKS` holds the vector marks that a PNG draws in place of the emoji (ADR-0206). |
| `STICKY_STYLES`, `fitText`, `textFrame`, `connectorPath`, `authorLine` | constant, function | The sticky styles, the text fit rule, and the connector and author row look, shared with the board scene. A style may carry an `edge` colour, as the aggregate's teal (ADR-0205). `authorLine` writes "Agent: " in front of an agent's token name and keeps it when the name clips. |
| `shapePoint`, `nameSpot`, `pinSpots` | function | The place and turn of the author's name and the pin avatars, along the bottom edge of the shape's own frame. They turn with a hotspot or opportunity diamond (ADR-0205). |
| `fontMetrics(buffer)`, `measureWith(metrics, size)`, `FontMetrics` | function, type | Read a TrueType file's advance widths and measure text with them. The server image and the poster measure with Inter (ADR-0208). |
| `BoardImageOptions.shadows`, `BoardImageOptions.within` | option | `shadows: false` leaves the shadows out. `within` draws only what reaches into a part of the area, while lanes and pivotal lines still span the area (ADR-0208). |
| `planPoster(input, options)`, `posterProblem(plan)`, `posterDocument(input, options, measures)`, `paperSize(paper, orientation)` | function | Plan a poster as one sheet or tiles with a 10 mm overlap, refuse one past 100 pages, warn when text prints under 2 mm, and write each page as an SVG in millimetres. The cover holds the name, format, date, legend, and page map (ADR-0208). |
| `PosterOptions`, `PosterPlan`, `PAPER_SIZES`, `POSTER_PAPERS`, `TILE_PAPERS`, `TILE_SCALES`, `DEFAULT_TILE_SCALE`, `MAX_POSTER_PAGES`, `MIN_READABLE_TEXT_MM`, `POSTER_FONT` | type, constant | The poster choices, the plan, A0 to A4 and Letter in millimetres, the print sizes 50, 75, and 100 percent, and the limits |

## Wrap-up report

The root export builds the wrap-up report that the app, the report route, and the MCP tool share (ADR-0208).

| Export | Kind | Contract |
|--------|------|----------|
| `buildBoardReport(doc, { exportedAt? })` | function | Reads the board into a `BoardReport`: events per lane in time order, the stretches between pivotal events, hotspots and opportunities with their events, revealed vote results, reactions unless hidden, the glossary, the format guide, and the wrap-up checks |
| `reportMarkdown(report, { image? })` | function | Writes the Markdown report. Sticky text goes through `markdownText`, so it can't add a heading, a link, or HTML. An `image` data URL adds a **Board image** section. |
| `reportCsv(report)`, `csvField(value)`, `REPORT_CSV_COLUMNS` | function, constant | Writes one CRLF row per sticky. A cell that starts with `=`, `+`, `-`, `@`, a tab, or a carriage return gets a leading apostrophe, unless it is a plain number. |
| `BoardReport`, `ReportSticky`, `ReportVote` | type | The report and its rows |

## Validation

`addSticky` and `updateSticky` check each given field before any write.

- A `kind` outside `STICKY_KINDS` throws `RangeError`.
- A `text` over 500 characters throws `RangeError`.
- A `note` over 500 characters throws `RangeError`.
- An `x` or `y` that is not a finite number throws `RangeError`.
- An `x` or `y` past `MAX_COORDINATE` either way throws `RangeError` (ADR-0080).
- On error the function writes nothing.

## Schema check

`src/schema.ts` holds the shared check that `sync-server` runs on each Yjs update and each REST write (ADR-0020). Each check returns null for a pass, or a reason. A reason never quotes sticky text.

`checkStickyValue` applies these rules in order:

| Rule | Reason |
|------|--------|
| The value is a `Y.Map` | "sticky value is not a map" |
| The key is a UUID | "sticky key is not a UUID" |
| The `id` field equals the key | "sticky id differs from its key" |
| A present `kind` is one of `STICKY_KINDS`. A missing kind passes (ADR-0007). | "kind is not one of STICKY_KINDS" |
| `text` is a string of at most 500 characters | "text is not a string", "text exceeds 500 characters" |
| A present `note` is a string of at most 500 characters | "note is not a string", "note exceeds 500 characters" |
| `x` and `y` are finite numbers | "x is not a finite number", "y is not a finite number" |
| `createdAt` is a finite number of 0 or more | "createdAt is not a finite number of 0 or more" |

- The check refuses a field outside `id`, `kind`, `text`, `x`, `y`, `createdAt`, and `note` (security finding S-005).
- `checkRoots` refuses a root other than `stickies`, `canvas`, the board object roots, and the workshop roots with the reason `root {name} is not allowed`.
- `checkCanvasRoot` refuses with `canvas root is not a map`, `canvas key {name} is not allowed`, or `phase is not one of PHASES`.
- A sticky field whose Yjs item holds more than one value fails with `field {name} holds more than one value` (ADR-0127).
- A stickies entry whose item holds more than one value fails with `sticky entry holds more than one value`.
- A `canvas` key whose item holds more than one value fails with `canvas key {name} holds more than one value`.
- A sticky map whose list part holds a live item fails with `sticky holds list content` (ADR-0129).
- `checkChangedStickies` reads only the keys it gets, so old stored data that breaks a rule still loads.
- The check accepts any finite `x` and `y`, so a canvas that already holds a far sticky keeps syncing (ADR-0080).
- A sticky map needs every field in its first update. A writer that adds one field per transaction fails. `addSticky` writes the whole map in one transaction.

## addSticky

- Input: a `Y.Doc` and a `StickyInput`.
- Output: the written `Sticky`. The id comes from `crypto.randomUUID()`. `createdAt` comes from `nextCreatedAt(Date.now())`, which is later than that of every earlier sticky of the process (ADR-0160). With no `kind`, the sticky gets `domain-event`.
- Effect: sets key `id` in the `stickies` map to a nested `Y.Map` with `id`, `kind`, `text`, `x`, `y`, and `createdAt`. A non-empty `note` adds the key `note`. An empty note stores no key.

## updateSticky

- Input: a `Y.Doc`, a sticky id, and a `StickyPatch`.
- Output: `true` for a known id. `false` for an unknown id, with no write.
- Effect: sets only the patch fields whose value differs, in one transaction. A patch with no change writes nothing.
- A `note` of "" deletes the `note` key. It writes nothing when the sticky holds no note.

## deleteSticky

- Input: a `Y.Doc` and a sticky id.
- Output: `true` when the sticky existed. `false` for an unknown id.
- Effect: removes the key from the `stickies` map, and every connector at the sticky, in one transaction (ADR-0190). A delete wins over a concurrent field update, by `Y.Map` semantics (ADR-0007).

## listStickies

- Input: a `Y.Doc`.
- Output: an array of plain `Sticky` objects. An empty document gives `[]`.
- Default: a sticky with no valid `kind` field reads as `domain-event`. No code rewrites it.
- Note: a sticky holds `note` only when its map holds a non-empty string under that key.
- Order: ascending `createdAt`, then ascending `id` for ties. Two documents with the same state list the same order.

## exportCanvas

- Input: a `Y.Doc`, a canvas id, and an optional `Date`.
- Output: a `CanvasJson` with `format`, `version` 2, `workshopFormat` from `formatOf`, `canvasId`, `exportedAt` (ISO 8601), and the stickies in `listStickies` order. Each sticky holds six keys, plus `note` when it holds one. An empty canvas gives an empty list.
- Coordinates: each `x` and `y` clamps to within `MAX_COORDINATE` either way. An older far sticky imports again at the range edge (ADR-0082).
- Case variants: export writes the first sticky per case-folded id, in `listStickies` order. The REST routes reach that same sticky. So a canvas with a case-variant pair from before ADR-0077 exports a file that imports again (ADR-0104).
- Effect: none. It reads the document and writes nothing.

## serialiseCanvas

- Input: a `CanvasJson`.
- Output: `JSON.stringify` text with a 2-space indent and a newline at the end. `parseCanvasJson` reads this text back to an equal object.

## parseCanvasJson

- Input: the text of a file.
- Output: a new `CanvasJson`. It holds only the known keys. It keeps the file version. A version 1 file yields no `workshopFormat` and no `note`. A version 2 file from before ADR-0198 names it `phase`, and the parser reads that key. A version 2 note of "" reads as no note.
- Errors: it throws `CanvasJsonError` and touches no document.

| Rule | Message |
|------|---------|
| Text is not a string, or is not JSON | "the file is not valid JSON" |
| Text is over 5,242,880 characters | "the file is too large" |
| The top level is not an object | "the top level is not an object" |
| `format` is not `eventstorming-canvas`, or `version` is not 1 or 2 | "unsupported format or version" |
| A version 2 `workshopFormat` is present and not one of `FORMATS` | "workshopFormat is not one of FORMATS" |
| A version 2 `phase`, with no `workshopFormat`, is not one of `FORMATS` | "phase is not one of FORMATS" |
| `canvasId` fails `^[a-z0-9-]{1,64}$` | "canvasId is not a valid canvas identifier" |
| `exportedAt` is not a string | "exportedAt is not a string" |
| `stickies` is not an array | "stickies is not a list" |
| A sticky is not an object | "sticky N is not an object" |
| A sticky `id` is not a UUID | "sticky N has an invalid id" |
| Two stickies share an id, ignoring case | "duplicate sticky id" |
| A sticky `kind` is not in `STICKY_KINDS` | "sticky N has an unknown kind" |
| A sticky `text` is not a string of 500 characters or fewer | "sticky N has invalid text" |
| A sticky `x` or `y` is not finite, or lies past `MAX_COORDINATE` (ADR-0080) | "sticky N has invalid coordinates" |
| A sticky `createdAt` is not finite, or is below 0 | "sticky N has an invalid createdAt" |
| A version 2 sticky `note` is present and not a string of 500 characters or fewer | "sticky N has an invalid note" |

N counts stickies from 1. The count check runs before the sticky checks.

## importCanvas

- Input: a `Y.Doc` and a parsed `CanvasJson`.
- Output: `{ added, skipped }`.
- Effect: one transaction per batch of `IMPORT_BATCH_SIZE` (250) stickies, so each sync message stays under the 1 MiB server cap. It adds each sticky whose id the `stickies` map lacks, with its own id and `createdAt`. It skips each id the map holds and leaves that sticky unchanged. A repeat import adds 0.
- Cap: when the new stickies would pass `MAX_CANVAS_STICKIES`, it throws `CanvasFullError` and writes nothing (ADR-0151).
- Format: when `data` names a format, the first transaction sets it through `setFormat`. A file with no stickies still sets it. A file with no format leaves the canvas format unchanged.

## Chat

`src/chat.ts` holds the chat rules that `sync-server`, `canvas-web`, and `agent-mcp` share (ADR-0035).

| Export | Contract |
|--------|----------|
| `CHAT_RADIUS` | 1,000 canvas units |
| `MAX_CHAT_TEXT_LENGTH` | 500 code points |
| `ChatPoint` | `{ x, y }` |
| `normaliseChatText(text)` | Turns each CRLF and lone CR into a line feed, then trims the text (ADR-0122). Returns null for 0 or over 500 code points, or a control character other than a line feed or tab. |
| `isChatPoint(x, y)` | True for finite numbers within 1e10 of zero |
| `isNearChat(a, b, radius?)` | True when the distance is at most the radius, `CHAT_RADIUS` by default |

## Voice

`src/voice.ts` holds the voice link rules that `canvas-web` applies (ADR-0036).

| Export | Contract |
|--------|----------|
| `VOICE_LINK_RADIUS` | 1,000 canvas units, equal to `CHAT_RADIUS` |
| `VOICE_DROP_RADIUS` | 1,200 canvas units |
| `MAX_VOICE_LINKS` | 6 |
| `VoicePeerPoint` | `{ peerId, x, y }` |
| `chooseVoiceLinks(self, peers, linked)` | Returns the nearest 6 peer ids, by distance and then peer id. A linked peer counts up to 1,200 units, any other up to 1,000. A bad point or an empty id never counts. |
| `isVoiceOfferer(selfId, peerId)` | True when `selfId` sorts first. That side sends the offer. |

## Live awareness

`src/liveAwareness.ts` holds the shapes and the lock rule that the app and the server share (ADR-0209).

| Export | Meaning |
|--------|---------|
| `AWARENESS_RATE_LIMIT`, `AWARENESS_RATE_WINDOW_MS` | 40 updates in 10,000 ms per connection |
| `LOCK_TIMEOUT_MS` | 12,000 ms with no update ends a lock |
| `MAX_EDITING_IDS`, `EDIT_MODES` | 100 ids, and the modes `add`, `edit`, and `drag` |
| `parseCursor(value)` | `{x, y}` within the board bounds, null, or undefined for a bad shape |
| `parseEditing(value)`, `parseStampedEditing(value)` | The editing field without and with a finite `since`. Ids lose duplicates. |
| `parseLiveUser(value)` | The server's `{id, name}` stamp. The id holds at most 200 characters and the name at most 64 code points. |
| `lockHolders(claims, now)` | A map from lower-case sticky id to its holder. The earliest `since` wins, then the lower client id. A claim older than `LOCK_TIMEOUT_MS` holds nothing. |

## Board snapshots

`src/snapshots.ts` and `src/image/compareSvg.ts` hold the snapshot rules that the app and the server share (ADR-0210).

| Export | Meaning |
|--------|---------|
| `MAX_SNAPSHOTS`, `MAX_SNAPSHOT_BYTES` | 50 snapshots per canvas, of at most 8 MiB each |
| `snapshotState(doc)` | The Yjs state of a copy of the board. It leaves out the ballots of an unrevealed vote and the reactions while they hide. The live board stays the same. |
| `loadSnapshot(state)` | A new document from stored bytes. Bytes that are no Yjs update throw. |
| `normaliseSnapshotName(raw)`, `automaticSnapshotName(step)`, `stepName(step)` | A trimmed name of 1 to 80 code points or null. An automatic name reads "End of" and the step that ended. |
| `boardImageInputOf(doc)`, `imageReactionsOf(doc)` | What the shared renderer draws from a document, with no reaction pill while reactions hide |
| `diffStickies(before, after)` | `{added, removed, moved, changed, unchanged}`. A move under 1 board unit (`MOVE_TOLERANCE`) is no move. `changed` names the fields in `DIFF_FIELDS` with their old and new values. |
| `compareSvg(earlier, later, diff, options)` | The later board over the area of both boards, with a mark per change. `COMPARE_MARKS` gives each mark a colour, a dash, and a letter, so colour never carries the meaning alone. |

## Merge rules

Yjs merges concurrent changes from any number of documents. Every copy that has received the same updates lists the same stickies. Delivery order does not matter. A state-vector exchange repairs dropped updates, and Yjs ignores duplicates (ADR-0018).

| Concurrent changes | Result |
|--------------------|--------|
| Two adds | Both stickies stay. Each has its own UUID key. |
| Changes to different fields of one sticky, such as text on one side and `x` on the other | Both changes stay. Each field is its own key in the nested `Y.Map`. |
| Changes to the same field of one sticky | One value wins on every copy. Yjs picks it by the client id of each document, not by time, so the later edit can lose. |
| A delete and a move or edit of the same sticky | The delete wins. The sticky is gone on every copy. |
| Two deletes of one sticky | The sticky is gone once |

No function shows a conflict to the user. A Yjs client id is a random number that each `Y.Doc` picks when it starts.

## Document schema

| Path | Type | Key |
|------|------|-----|
| `doc.getMap("stickies")` | `Y.Map<Y.Map<unknown>>` | sticky UUID |
| `doc.getMap("canvas")` | `Y.Map<unknown>` | `phase`, which stores the workshop format (ADR-0198), and `name`. The root appears when a writer first sets one. |
| `doc.getMap("lanes")` | `Y.Map<Y.Map<unknown>>` | lane UUID (ADR-0190) |
| `doc.getMap("frames")` | `Y.Map<Y.Map<unknown>>` | frame UUID |
| `doc.getMap("connectors")` | `Y.Map<Y.Map<unknown>>` | connector UUID |
| `doc.getMap("workshop")` | `Y.Map<unknown>` | the facilitator keys `step`, `timerEndsAt`, `timerSeconds`, `holdHotspots`, `narrator`, `voteState`, and `votesEach` (ADR-0191), `askedMissing` (ADR-0193), `hideReactions` (ADR-0206), and `guideDone` (ADR-0207) |
| `doc.getMap("votes")` | `Y.Map<string[]>` | subject |
| `doc.getMap("pins")` | `Y.Map<string[]>` | subject |
| `doc.getMap("reactions")` | `Y.Map<Record<string, string[]>>` | subject. Each value maps a sticky UUID to that person's reaction ids (ADR-0206). |
| `doc.getMap("people")` | `Y.Map<string>` | subject |

The full field table lives in `src/sync-server/docs/data-contract.md`.
