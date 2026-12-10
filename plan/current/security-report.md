---
title: "Security Report - 0000009-presence-history"
summary: "Security review of the presence registry, the history recorder and store, the two read routes, the stateless pushes, the browser panels, and the two MCP tools."
---
# Security Report - 0000009-presence-history

**Skill:** [validate-and-accept](../../.claude/skills/ravintio-validate-and-accept/SKILL.md)
**Feature:** 0000009-presence-history
**Version:** 0.9.0

> It is advisory. The review makes no code changes. All findings require human review before action.

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** sync-server, canvas-web, agent-mcp
**Review Scope:** code review and dependency audit over `git diff origin/main -- src/` (47 files)

No critical or high finding exists. Three medium findings stay open.

- An editor can hide the history panel from every browser with an emoji sticky (S-001).
- A `preferred_username` that holds an email reaches every member (S-002).
- The history write queue has no bound under drag load or a large import (S-003).

Every store query takes bound parameters. The browser renders names and excerpts as React text. Pushes reach only tracked connections of the same canvas. Each read checks current access. No token reaches a log, a push, or a response.

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | injection | canvas-web | The server cuts excerpts to 80 code points (`src/sync-server/src/history.ts:71-75`). The browser checks `excerpt.length <= 80` in UTF-16 units (`src/canvas-web/src/historyApi.ts:89-90`). A node check showed 80 emoji give length 160 and fail. One bad entry fails the whole page (`historyApi.ts:100,140-141`). The panel then shows "History is unavailable" (`src/canvas-web/src/HistoryPanel.tsx:93,147`). The push of that entry is dropped (`src/canvas-web/src/session.ts:117`). Path: an editor writes 41 or more emoji in a sticky. The entry blocks the newest page for the next 50 entries. Older pages stay unreachable until the cap evicts it. An editor can thus hide their own trail from browsers. Names hit the same rule. `session.ts:84` and `historyApi.ts:85` count UTF-16, while the server and agent `NAME_PATTERN` count code points (`src/sync-server/src/presence.ts:59`, `src/sync-server/src/agentTokens.ts:90`). A token name of 33 emoji fails every presence push of its canvas (`session.ts:106`). | Count code points in the browser with `Array.from(value).length`. Drop one bad entry or actor rather than the whole page or push. | not mitigated |
| S-002 | medium | data-exposure | sync-server | `personName` takes `preferred_username` as it stands (`src/sync-server/src/presence.ts:57-62`). Keycloak sets the username to the email when the realm uses email as username, or when a user picks an email as username. The repository holds no realm config that rules this out. The name then reaches every member in presence pushes (`src/sync-server/src/index.ts:233-242`), `GET /presence`, history rows (`history.ts:344`), and `GET /history`. The column keeps it for up to 10,000 entries. The AC-3 tests use a username without `@` (`src/sync-server/test/presence-history-api.test.ts:180`). | Treat a username that contains `@` as absent and fall back to "Person" plus 8 subject characters. Add a test with an email-shaped username. | not mitigated |
| S-003 | medium | config | sync-server | The recorder chains one promise per canvas with no length cap (`history.ts:281-287`). A drag emits one transaction per frame, and each merge is one `update` round trip (`history.ts:311-312`). Ten editors who drag at 60 fps queue 600 writes a second on one canvas. If PostgreSQL falls behind, memory and push lag grow without limit. Each `add` or `delete` runs the cap `delete` with `offset 9999` over the index (`history.ts:173-183`). One import of N stickies queues N appends, each with that scan. The 10,005-insert test needs a 180 s timeout (`src/sync-server/test/history-store.test.ts:100`). No rate limit exists on Yjs edits (0000007 S-004). | Coalesce pending merges for one key in memory before the write. Cap the queue per canvas and log `history-dropped` past it. Run the cap `delete` every 100 inserts, not on each. | not mitigated |
| S-004 | low | injection | sync-server | `before` accepts 19 digits (`src/sync-server/src/canvasApi.ts:58,169`). A value above 9223372036854775807 passes the pattern. The `$2::bigint` cast then fails in PostgreSQL (`history.ts:206`), so the caller gets a 500 rather than 400 `invalid-query`. The query stays parameterised, so no injection results. | Compare `BigInt(before)` with the bigint maximum in `parseHistoryQuery` and answer 400. | not mitigated |
| S-005 | low | auth | sync-server | A REST call keeps its caller present for 60 s (`presence.ts:162-172`). Token revocation does not clear that timer. A revoked agent stays in the list for up to 60 s. Yjs and stream holds end at once through `closeConnections` (`index.ts:285`, `src/sync-server/src/events.ts:440`). | Clear REST entries of the subject on each closeConnections call. | not mitigated |
| S-006 | low | config | sync-server | Every hold, release, and rename pushes the full list to every connection of the canvas (`index.ts:236-243`). N clients that join or reconnect send N squared messages. A flapping client draws one push per join and leave. The registry itself stays bounded. Idle entries and empty canvases leave the map (`presence.ts:140-147`). The merge map `latest` grows per actor and sticky while the document stays loaded (`history.ts:304`). | Debounce presence pushes per canvas, for example 100 ms. Drop `latest` keys older than the merge window. | not mitigated |
| S-007 | low | data-exposure | sync-server | Presence and history send the OIDC subject and the agent token id to every member, viewers included (`presence.ts:70-76`, `history.ts:138`). The token id is a UUID apart from the secret (`agentTokens.ts:117-129`). Revocation needs the owner. History keeps a removed member's subject and name after they leave. | Accept, as 0000007 S-010 already exposes subjects on the stream. Document the retention of names in history. | accepted |
| S-008 | low | injection | agent-mcp | Actor names and excerpts reach the model as data. Both tools carry the untrusted note and `readOnlyHint` (`src/agent-mcp/src/tools/activity.ts:7-8,32,46`). The OpenAPI text marks `excerpt` as untrusted (`src/sync-server/docs/openapi.yaml:519`). The residual risk rests with the host, as in 0000008 S-001. | none beyond 0000008 S-001 | partly mitigated |
| S-009 | informational | injection | sync-server, canvas-web | Query construction holds up. `append`, `mergeLatest`, and `page` use `$n` parameters only (`history.ts:155-213`). `parseHistoryQuery` rejects repeats, bad patterns, and limits outside 1 to 100 before any read (`canvasApi.ts:161-174,416-417`). The browser and MCP build queries with `URLSearchParams` (`historyApi.ts:127-132`, `activity.ts:14-20`). The browser renders names and excerpts as JSX text (`src/canvas-web/src/PresenceList.tsx:19`, `HistoryPanel.tsx:152,155`). No `dangerouslySetInnerHTML` exists in canvas-web. `parseStatelessMessage` catches bad JSON, checks each field, and copies only schema fields (`session.ts:93-123`). | none | mitigated |
| S-010 | informational | auth | sync-server | Access holds up. Both routes run `authenticate` and `roleOf` before any read (`canvasApi.ts:419-420`, `canvasApi.ts:251-258`). `onCall` fires only after both pass (`canvasApi.ts:421`). Pushes go to tracked connections whose `canvasId` matches (`index.ts:240-241,252-253`). The access check runs before the hold (`index.ts:464-473`, `events.ts:452-455`). Release removes the entry on close (`index.ts:260-264`). Client awareness never feeds presence (`index.ts:471-473`). | none | mitigated |
| S-011 | informational | data-exposure | sync-server | Credential handling holds up. Pushes and responses carry names and ids only. `history-write-failed` and `history-push-failed` log the canvas id and code (`history.ts:293,324`). Agent names follow `NAME_PATTERN`, which bars control characters (`agentTokens.ts:90`). | none | mitigated |

## Dependency Audit

`git diff origin/main -- '**/package.json' pnpm-lock.yaml` is empty. The feature adds no package and changes no version. `sendStateless` comes from Hocuspocus, already in the tree.

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | none | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Hidden history | An editor writes an emoji sticky | canvas-web | medium | medium | Server caps the excerpt | Browser counts UTF-16 (S-001) |
| Email exposure | Realm uses email as username | sync-server | medium | medium | No email claim fallback | No `@` check (S-002) |
| Name spoofing | Forged awareness name | sync-server | low | medium | Names from verified tokens only | none |
| Read after access loss | Removed member calls a route | sync-server | low | low | Access check per read | none |
| Cross-canvas push | Push to the wrong canvas | sync-server | low | medium | `canvasId` filter on tracked connections | none |
| Write flood | Drags or large imports | sync-server | medium | medium | 5 s merge, 10,000-entry cap | Unbounded queue, cap scan per insert (S-003) |
| Push storm | Many joins or flapping clients | sync-server | low | low | Push only on change | No debounce (S-006) |
| Prompt injection | Excerpt steers an agent | agent-mcp | medium | medium | Untrusted note, read-only hints | Host behaviour (S-008) |

## Risk register cross-check

| Risk | Code state |
|------|------------|
| R-001 Drag flood | Mitigated for rows. One entry per drag (`history.ts:311`, `src/sync-server/test/history.test.ts:178`). Each frame still costs one `update` (S-003). |
| R-002 Unbounded history | Mitigated. The cap runs on each insert (`history.ts:173-183`, `history-store.test.ts:100`). Its cost stays open (S-003). |
| R-003 Forged name | Mitigated. Names come from the verified context (`index.ts:449,456,471-473`). Test: `src/sync-server/test/presence.test.ts:362`. |
| R-004 Read after access loss | Mitigated (S-010). Test: `presence-history-api.test.ts:180`. |
| R-005 Email exposure | Open. No email claim fallback exists. An email-shaped username still passes (S-002). |
| R-006 Failed write blocks edit | Mitigated. The recorder catches and logs (`history.ts:322-325`). Test: `history.test.ts:240`. |
| R-007 Gaps without a stream | Mitigated. The recorder attaches at load (`index.ts:478-483`). Test: `src/sync-server/test/history-wiring.test.ts:106`. |
| R-008 Ghost entries | Mitigated. `onClose` releases the hold (`index.ts:459`). REST entries expire after 60 s (`presence.ts:165-168`). Revoked REST callers linger 60 s (S-005). |
| R-009 Prompt injection | Partly mitigated (S-008). |
| R-010 Push lag | Mitigated for the measured case. p95 tests exist (`presence.test.ts:331`, `history-wiring.test.ts:140`). The push fan-out stays quadratic (S-006). |
| R-011 Shared test database | Not a security risk. |
| R-012 Typecheck of hand-built context | Not a security risk. `canvas-api.test.ts` gained the field. |

## Recommendations

Ordered by priority:

1. Count code points in the browser checks, and drop one bad item rather than the whole page (S-001).
2. Treat an `@` in `preferred_username` as absent (S-002).
3. Coalesce merges, cap the write queue, and run the cap `delete` less often (S-003).
4. Answer 400 for a `before` above the bigint maximum (S-004).
5. Clear REST presence on revocation and debounce presence pushes (S-005, S-006).

No critical or high finding is open.
