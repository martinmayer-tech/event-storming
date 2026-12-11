---
title: "Security Report - Proximity text chat"
summary: "Security review of the chat store, the chat routes and push, the chat panel, and the MCP chat tools."
status: "active"
version: "0.15.0"
---
# Security Report - Proximity text chat

**Feature:** 0000024-proximity-text-chat
**Version:** 0.15.0

> This review is advisory. It makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** `board-model`, `sync-server`, `canvas-web`, `agent-mcp`, `e2e`
**Review Scope:** code review, dependency audit, and threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | low | data-exposure | `sync-server` | `src/sync-server/src/index.ts` pushes each chat message to every connection of the canvas. A far member's browser holds the text, and the panel hides it. ADR-0035 records that proximity filters the view only. | Keep the panel note that every member can read chat. A later row may filter the push on the server. | accepted |
| S-002 | low | config | `sync-server` | `src/sync-server/src/chat.ts` keeps one `CanvasChat` entry per canvas with chat, and one rate entry per actor that sent there. It never drops an empty entry. Growth needs canvas access, and each rate entry holds at most 10 times. A restart clears it. | Drop an empty canvas entry and stale rate entries in a later row if memory use grows. | accepted |
| S-003 | low | injection | `canvas-web` | `src/canvas-web/src/ChatPanel.tsx` renders chat text and names as React text nodes. No `dangerouslySetInnerHTML` exists. `isChatMessage` drops a malformed push. | None. | mitigated |
| S-004 | low | injection | `agent-mcp` | Chat text from members reaches agents through `read_chat`. The tool descriptions in `src/agent-mcp/src/tools/chat.ts` mark text and names as untrusted data. | None beyond the note. The MCP host decides how far it trusts tool output. | mitigated |
| S-005 | informational | injection | `sync-server` | `readChatBody` in `src/sync-server/src/canvasApi.ts` takes exactly `text`, `x`, and `y` within 4,096 bytes. `normaliseChatText` refuses control characters other than a line feed or tab. `parseChatQuery` takes `after` of 1 to 15 digits and finite x and y together. | None. | mitigated |
| S-006 | informational | data-exposure | `sync-server` | A message actor holds `kind`, `id`, and `name` from the verified token, never an email. No log line holds chat text. `chat-api.test.ts` scans every log line for a sentinel text. | None. | mitigated |

No critical, high, or medium finding exists.

## Credential handling

- The chat routes reuse the `/api/v1` access check. A revoked agent token gets 401, and a non-member gets 403.
- No route or log line holds a token. The MCP tools send the token in the `Authorization` header only.

## Path traversal

- No chat code reads or writes a file. The canvas id passes the existing `isValidCanvasId` check.

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | - | none | - | none |

The run adds no package. `pnpm-lock.yaml` has no change.

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Flood (R-001) | A member or agent posts in a loop | `sync-server` | medium | medium | 10 messages per 10 s per actor and canvas, 429 `rate-limited`, and the 200-message cap | One person with several agent tokens gets 10 per token |
| Privacy mistaken (R-002) | A person shares a secret with a near colleague | `canvas-web` | medium | medium | The panel note and ADR-0035 | The push reaches far browsers (S-001) |
| Markup or control text (R-003) | A post with HTML or a NUL | `canvas-web`, `sync-server` | low | high | React text nodes and the control-character check | none |
| Prompt injection (R-004) | Chat text steers an MCP agent | `agent-mcp` | medium | medium | The untrusted-data note | Depends on the host |
| Text on disk or in logs (R-005) | A log line or a table holds chat | `sync-server` | low | medium | Memory store and the log sentinel test | none |
| Stale cursor (R-006) | A reader keeps a cursor past a restart | `sync-server` | medium | low | An `after` above the latest `seq` counts as 0 | none |
| Push cost (R-007) | Many chat pushes on a busy canvas | `sync-server` | low | medium | One stateless message per chat message, bounded by the rate limit | none |
| Mock break (R-008) | Page tests mock `SceneNavigation` | `canvas-web` | high | low | `pain-points-panel.test.tsx` gains `viewCentre` | none |

## Risk register cross-reference

| Risk | Status in code |
|------|----------------|
| R-001 | mitigated: `chat.ts` rate window and cap, tested in `chat-store.test.ts` and `chat-api.test.ts` |
| R-002 | mitigated in the view: the panel note. S-001 stays accepted. |
| R-003 | mitigated: `normaliseChatText` and React text, tested with a NUL post |
| R-004 | mitigated: the untrusted note, tested in `chat-tools.test.ts` |
| R-005 | mitigated: the memory store and the log sentinel test |
| R-006 | mitigated: tested in `chat-store.test.ts` |
| R-007 | mitigated: one push per message |
| R-008 | mitigated: the mock gains `viewCentre`, and the canvas-web suite passes |

## Recommendations

1. Filter the chat push on the server by distance if members expect privacy from proximity.
2. Drop empty chat entries and stale rate entries if long-running servers show memory growth.
