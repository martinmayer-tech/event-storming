---
title: "Migration proposal: workshop state, votes, pins, and people"
summary: "Adds an optional author and two walk-through ticks to each sticky and four new roots to each canvas document. Additive and non-destructive."
status: "proposed"
version: "0.15.0"
---
# Migration proposal - workshop state, votes, pins, and people

**Component:** sync-server
**Feature:** 0000175-arrow-voting
**Migration ID:** M-012
**Schema version:** 0.14.0 to 0.15.0
**Destructive:** no
**Decision:** ADR-0191, decided by the agent as an additive change

## Change

Each nested sticky `Y.Map` in the `stickies` map gains three optional fields.

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| author | string | yes | none, absent until set | A subject of 1 to 200 characters with no control or bidi control character |
| validated | boolean | yes | none, absent until set | Only `true`. A write of `false` deletes the key. |
| resolved | boolean | yes | none, absent until set | Only `true`. A write of `false` deletes the key. |

Each canvas document gains four roots, each a `Y.Map`:

- `workshop`, with the keys `step`, `timerEndsAt`, `timerSeconds`, `holdHotspots`, `narrator`, `voteState`, and `votesEach`
- `votes`, keyed by subject, each a list of up to 10 sticky UUIDs
- `pins`, keyed by subject, each a list of up to 100 sticky UUIDs
- `people`, keyed by subject, each a display name

`checkRoots` allows the four new roots. The update check refuses a bad key or value, and more than 1,000 entries in a keyed root. It also applies the writer rules of ADR-0191:

- Only an owner changes `workshop`.
- A person changes only their own ballot and pins. An owner may clear any ballot.
- No client changes `people`, and no REST write touches a workshop root.

The change adds no SQL table, no column, no index, and no relationship. It drops nothing and renames nothing.

## Data steps

- No step rewrites stored data. A missing root reads as no workshop state, no votes, no pins, and no names. A missing tick reads as not ticked, and a missing author draws no strip.
- Each root appears only when a writer first adds to it.
- `board-model` functions write the new roots and fields. The invariant that only `board-model` writes the document holds.
- The `canvas_documents` rows keep their stored Yjs state. The new data travels inside that state, so no SQL migration file applies.
- The canvas file keeps the ticks and leaves the author out, so an import never names a person from another canvas.

## Rollback

An older server refuses an update that touches a new root, because its `checkRoots` does not know them. Rolling back the server therefore needs the clients rolled back too. Stored documents stay readable by the newer code.
