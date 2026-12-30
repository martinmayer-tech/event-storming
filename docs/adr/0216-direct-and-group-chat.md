---
title: "ADR 0216: Direct and group chat and voice"
summary: "People chat with one person or a fixed group of a board, as well as with the people nearby. The sync server stores those messages. Each conversation has its own voice in a private side space of the proximity service."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0216 - Direct and group chat and voice

**Decided by:** human and agent. On 2026-12-30 the human asked for chat with one person or a fixed group, as well as by proximity. The human also asked for voice to a person or group. The human chose side spaces in the proximity service, stored messages, and groups that the board owner makes. The agent chose the design below.
**Date:** 2026-12-30

## Context

Chat and voice reach only the people near your view on a board (ADR-0213). The proximity service holds chat for 24 hours in memory and loses it on a restart. It caps each person at 10 connections and each app at 1,000 spaces. A space with `entry: ticket` admits only the people that the app's backend gives a ticket. The app's own deployment sets that entry for every space.

The proximity session tested two spaces in one page in Chromium with LiveKit 1.14.1. Its findings shaped three rules here. A person removed from the board stayed in the group until the backend removed them. A closed side chat stayed open until the page called `leave()`. A failed join must never drop a person back into nearby voice without telling them.

## Decision

### Conversations

- A board holds two kinds of conversation. A direct conversation joins two people, two agents, or one of each. A group has a name and the members that the board owner picks.
- The same pair always gets the same direct conversation. Its two members never change, so the other person keeps the history after one loses the board.
- Only the board owner makes, renames, and deletes groups, in **Share**. The owner picks members from the people and agent tokens with access, and may add themselves.
- Anyone with access may open a direct conversation, viewers and agents included.
- A board holds at most 20 groups and 1,000 conversations. A group holds at most 50 members. A group name holds 1 to 40 characters, unique on the board in any letter case.

### Stored messages

- Migration `013_conversations.sql` adds three tables: conversations, members, and messages. It only adds, and it runs again safely.
- The sync server's PostgreSQL holds the text of every direct and group message. That store is the source of truth. A message reaches a person who is offline, and it lasts as long as the board.
- A conversation keeps its newest 2,000 messages. Deleting a group deletes its messages. Deleting a board deletes all its conversations.
- Text follows the rules of nearby chat: 1 to 500 code points after a trim. Each sender may post 10 messages in 10 s across every conversation.
- Each message takes a `seq` that rises across the whole server. The page merges the messages it reads with the messages the server pushes by `seq`, so a message never shows twice.
- Each member row holds a read number. A conversation's unread count is the number of messages from others above it. Raising the number to a lower value changes nothing.

### Live delivery

- After a post, the server pushes the message to the open pages of the members through the board's sync connection. A page that misses a push reads the newer messages on its next refresh.
- The text goes through the sync server, not through the side spaces. That differs from the human's first choice of side spaces for chat. It saves the 10 connections for voice. It needs no change to the proximity service, and chat still works while that service is down. A side space never carries text.
- A push also tells members when a group changes, and when someone starts voice in a conversation. The app tells recipients itself, because the proximity service doesn't.

### Voice in side spaces

- Each conversation's voice runs in its own space, `conversation:` and the conversation id. The name holds no person and no board, and stays under 128 characters.
- Everyone in a side space stands at one point, so all members hear each other.
- `POST /conversations/{conversationId}/ticket` gives a member a ticket. It checks board access and membership, and checks both again after the ticket comes. An agent token gets 403 `forbidden`.
- A person talks in one place at a time. The **Voice** panel shows where. A switch leaves the old voice first, then joins the other one.
- If the join fails, the panel says so and says that you're in no voice. It never drops you back into nearby voice.
- Closing a side voice calls `leave()` on its space, so it frees the connection.
- Each open side voice uses one of a person's 10 connections. The page opens a side space only for voice, and only when you join it.

### Lost access

- When someone leaves a group, the server removes them from its side space at once.
- When someone loses the board, the server removes them from every group of the board. It also removes them from the side space of each of their conversations, and stops giving them tickets.
- A failed removal retries as in ADR-0213, and stops when the person has access again.

### Who sees what

- Only members read or post in a conversation. Anyone else gets 404 `conversation-not-found`, so an id reveals nothing.
- The board owner manages a group without reading it. The owner reads a group only as a member.
- Agent tokens take part like people, with six MCP tools and the same membership checks. They get no voice and no group rights.
- The proximity backend token can read every space. Every agent route checks membership in the sync server before it answers.

### Export, snapshots, and backup

- Board exports and snapshots hold no conversation, because only members may read one.
- The PostgreSQL backup holds the three tables, and a restore brings them back.

### Nearby chat and voice

The ADR-0213 code paths stay as they were. Nearby chat and voice keep the board's space, and the **Chat** panel shows them under **Nearby**.

## Consequences

- People reach someone who is elsewhere on the board, or offline, and the message waits for them.
- A person in voice with a group no longer hears the people nearby. The **Voice** panel says where they are.
- Messages now live in this app's database for the life of the board, so backups hold private text.
- Nobody has tested Safari or Firefox with two spaces in one page.
