# Changelog (0000214-direct-and-group-chat, 30 Dec 2026)

**Feature:** Direct and group chat and voice
**Version:** 0.59.0
**PR:** [#254](https://github.com/martinmayer-tech/event-storming/pull/254). The north-star skill sets the link in its post-merge commit.

## What changed

- The **Chat** panel has three views: **Nearby**, **People**, and **Groups**. The **Chat** button and each view show an unread count.
- Anyone with access messages one person directly. The board owner makes, edits, and deletes groups in **Share**.
- The sync server stores direct and group messages, so they wait for people who are offline. Only members read them.
- Each conversation has its own voice in a private side space of the proximity service. The **Voice** panel switches on purpose and leaves the old voice first.
- A person who leaves a group, or the board, leaves its voice at once.
- Agents read and post where they are members, through 12 REST routes and six MCP tools.
- Migration 013 adds three tables. ADR-0216 records the design.

## Why

The human asked for chat and voice with one person or a fixed group, as well as with the people nearby.

## Deviations

- The text of direct and group chat goes through the sync server, not through side spaces. Side spaces carry voice only, which saves connections and keeps chat working while the proximity service is down.
- Nobody has tested Safari or Firefox with two spaces in one page.

## Validation results

- sync-server 789 passed with 8 skipped, canvas-web 983, and agent-mcp 325.
- `direct-group-chat.spec.ts` passes 2 of 2 against the proximity service, with axe-core on **Share**, **Chat**, and **Voice**.

## Skipped phases

None
