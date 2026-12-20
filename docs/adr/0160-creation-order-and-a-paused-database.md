---
title: "ADR 0160: Creation order and a paused database"
summary: "Each new sticky gets a later creation time than the last, and the database tests wait through pauses."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0160 - Creation order and a paused database

**Feature:** 0000143-database-test-stability
**Decided by:** agent
**Date:** 2026-12-20T03:54:51Z

## Context

Stickies sort by creation time and then by id. Two stickies made in one millisecond took a random order, so seven tests could fail by chance. Database tests also failed at the 10 s hook limit. On 2026-12-20 the Docker VM had no free swap and paused every container for up to 4.5 s at a time, and once for more than 30 s. A database with `fsync=off` paused as much.

## Decision

- `addSticky` gives each sticky a creation time after the last one of its process, so stickies list in the order someone made them.
- When the last time is more than 10 s ahead, the clock moved back, and the next sticky follows the clock.
- Tests and hooks of the sync server get 120 s, and a wait for something that must happen gets 60 s.
- `resetDatabase` drops its tables in one statement.
- The 2 s store test passes when one of five stores takes under 2 s. A wrong debounce delays all five.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Sort by text in seven tests | No product change | The next test meets the same trap, and people still see a random order | The cause is in the product |
| Retry failed tests | One setting | A retry hides a real fault | The causes are known |
| Turn off disk sync in the test database | Faster writes | The pauses stay the same | A measurement ruled it out |

## Consequences

**Positive:**
- A failed test points to a real fault.
- An agent that adds stickies quickly reads them back in order.

**Negative:**
- A test that truly blocks takes up to 120 s to fail.
- A burst of adds can date a sticky a few seconds ahead.
