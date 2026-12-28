---
title: "Migration proposal: team agent tokens"
summary: "Lets an agent token hold the team scope with no canvas, and adds the agent_token_canvases table for the boards a team token creates. Additive and non-destructive."
status: "proposed"
version: "0.17.0"
---
# Migration proposal - team agent tokens

**Component:** sync-server
**Feature:** 0000183-mcp-board-building
**Migration ID:** M-014
**Schema version:** 0.16.0 to 0.17.0
**Destructive:** no
**Decision:** ADR-0194, decided by the agent as an additive change

## Change

The file `src/sync-server/migrations/010_team_agent_tokens.sql` changes `agent_tokens` and adds one table.

`agent_tokens` gains these changes:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| canvas_id | text | yes, from no | none | Null for a team token. The reference to `canvases` stays. |
| scope | text | no | `canvas` | Check `scope in ('canvas', 'team')` |

- The check `agent_tokens_scope_canvas` holds that a canvas token has a canvas and a team token has none.
- The index `agent_tokens_created_by_idx` on `created_by` serves the revoke of a removed person's tokens.

`agent_token_canvases` records the boards each team token created:

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| token_id | uuid | no | none | References `agent_tokens (token_id)` with `on delete cascade` |
| canvas_id | text | no | none | References `canvases (canvas_id)` with `on delete cascade` |
| created_at | timestamptz | no | `now()` | Time the token created the board |

The primary key is `(token_id, canvas_id)`. The index `agent_token_canvases_canvas_id_idx` on `canvas_id` serves the cascade from a deleted canvas.

The change drops nothing and renames nothing. It needs no human approval, because it only loosens one column and adds a column, a check, two indexes, and a table.

## Data steps

- No step rewrites stored data. Each older row gets `scope` `canvas` and keeps its `canvas_id`, so it passes the new check.
- The token stays a SHA-256 hash, as ADR-0019 requires. No column holds a secret.
- The memory store keeps the same fields in memory.

## Rollback

The rollback drops `agent_token_canvases`, the check, the index, and `scope`. It must first delete every team token row, because `canvas_id` turns non-null again. A rollback is destructive, so it needs human approval.
