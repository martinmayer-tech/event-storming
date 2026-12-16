---
title: "Story Map - 0000127-mcp-short-token-renewal"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000127-mcp-short-token-renewal

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Call the canvas | Use a fresh short token with no renewal | US-001 | REQ-001 |
| Call the canvas | Renew a short token at half its lifetime | US-001 | REQ-001 |
| Call the canvas | Back off after a failed renewal | none | gap: out of scope |

## Gaps

- Backoff after a failed renewal stays out of scope. No probe showed a fault there.
