---
title: "Story Map - 0000140-mcp-token-endpoint-check"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000140-mcp-token-endpoint-check

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Run an agent | Renew the access token | US-001 | REQ-001 |
| Run an agent | Learn why a renewal failed | US-001 | REQ-001 |
| Run an agent | Pin the provider host | none | gap: out of scope |

## Gaps

- Some providers serve tokens from another host, so no host check runs.
