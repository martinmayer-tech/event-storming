---
title: "Requirement: REQ-001 - Voice range"
summary: "Shared rules pick the peers a browser links to: within 1,000 canvas units, kept until 1,200, and at most 6."
status: "active"
version: "0.16.0"
---
# Requirement: REQ-001 - Voice range

**Feature:** 0000025-proximity-voice
**Source:** US-001
**Priority:** must-have

## User Story

As a collaborator in voice, I connect only to people in voice near my view, so that board distance works like room distance.

## Functional Requirements
- Component: board-model, in a new `src/voice.ts`, re-exported from `src/index.ts`.
- Constants: `VOICE_LINK_RADIUS` equals `CHAT_RADIUS` (1,000). `VOICE_DROP_RADIUS` is 1,200. `MAX_VOICE_LINKS` is 6.
- `chooseVoiceLinks(self, peers, linked)` returns the peer ids a browser should link to.
  - `self` is a `ChatPoint`. `peers` lists `{ peerId, x, y }`. `linked` holds the peer ids linked now.
  - A linked peer stays eligible up to `VOICE_DROP_RADIUS`. Any other peer is eligible up to `VOICE_LINK_RADIUS`.
  - The function sorts eligible peers by distance, then by peer id, and returns the first `MAX_VOICE_LINKS`.
  - It skips a peer whose point fails `isChatPoint`, and a peer whose id is empty.
- `isVoiceOfferer(selfId, peerId)` is true when `selfId` sorts before `peerId`. That side sends the offer.

## Acceptance Criteria
- [ ] AC-1: No peers, no links
  - Given a self point and an empty peer list
  - When the browser calls `chooseVoiceLinks`
  - Then it returns an empty list
- [ ] AC-2: Link and drop ranges
  - Given peers at 900, 1,100, and 1,300 units from self
  - When the browser holds no link, and again when it holds a link to each
  - Then the first call returns the peer at 900 only, and the second returns the peers at 900 and 1,100
- [ ] AC-3: The nearest 6, and bad peers skipped
  - Given 8 eligible peers, 2 at one distance, and a peer with a non-finite point
  - When the browser calls `chooseVoiceLinks`
  - Then it returns the nearest 6, breaks the tie by peer id, and skips the bad peer
  - And `isVoiceOfferer("a", "b")` is true and `isVoiceOfferer("b", "a")` is false

## Dependencies
- ADR-0035: `CHAT_RADIUS` and `isChatPoint`
- ADR-0036: voice design

## Input Validation

- [ ] Input source: the voice roster from the server push
- [ ] Allowed character pattern: finite points within 1e10, through `isChatPoint`
- [ ] maximum length: 50 peers per roster
- [ ] Failure behaviour: the function skips a bad peer
- [ ] Logging policy: raw value not logged
