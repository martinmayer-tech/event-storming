---
title: "Build Log - 0000025-proximity-voice"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000025-proximity-voice

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000025-proximity-voice` |
| Pipeline start | `2026-12-11T04:35:40Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T04:35:40Z` |
| End | `pending` |
| Wall clock | `pending` |
| Wall clock (s) | `pending` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started a clean-clone run of pnpm install and pnpm test with PostgreSQL, output in the session scratchpad as baseline-0000025.txt (2026-12-11T04:35:55Z)
- Backlog: pulled in 0000025, the source of this row. No other entry is open (2026-12-11T04:36:45Z)
- P0 exchange (topology): Q: how does audio travel? / A: peer to peer between browsers over WebRTC, through coturn when a direct path fails. Audio never passes the sync server. [source: north-star stack] (2026-12-11T04:37:13Z)
- P0 exchange (proximity): Q: who hears whom? / A: a person in voice connects to other people in voice within 1,000 canvas units of their view centre, at most 6 nearest. A link drops past 1,200 units, so a small pan does not flap. [source: agent] (2026-12-11T04:37:13Z)
