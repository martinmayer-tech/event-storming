# Design - 0000024-proximity-text-chat

## Feature
- Problem: collaborators near each other on the canvas cannot talk. The human's proximity chat experiment asks for text chat by place on the board, for people and agents.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000023)
- Feature ID: 0000024-proximity-text-chat
- Discovery: see `plan/current/discovery.md`
- Version: 0.15.0 (minor bump from 0.14.0, new routes and a new panel)

## Product Layer
- User stories:
  - US-001: As a collaborator, I send a short message from my place on the canvas, so that people nearby read it
  - US-002: As a collaborator, I read and send messages near my view in a chat panel, by mouse or keyboard
  - US-003: As an agent, I send and read chat through the REST API at a canvas point I choose
  - US-004: As an agent, I send and read chat through MCP tools, so that I need no HTTP code
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0019, ADR-0021, ADR-0022, ADR-0023
- Integrations: Hocuspocus stateless messages, the agent REST API, and the MCP server

## Architecture Layer
- Latency target: a message reaches a connected browser near it with p95 below 500 ms on a local run.
- Availability target: chat lives in memory. A server restart clears it by design.
- Scalability target: at most 200 messages per canvas, each at most 24 hours old. Each actor sends at most 10 messages per 10 s on one canvas.
- Security:
  - Sending and reading need access to the canvas. Every role may send, because chat does not change the canvas.
  - The server names the sender from verified data only, as presence does (ADR-0023).
  - The server checks the text, 1 to 500 characters with no control character except a line break, and a finite point.
  - Proximity filters the view. It does not hide chat from a member. The panel says so.
  - Data classification: internal. Messages hold display names and free text.
- Data privacy: chat never reaches a disk or a log. The 200-message and 24-hour caps bound retention.
- Observability: the server logs a refused send with the canvas id and the error code, never the text.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, Hocuspocus 4.10, React 19, MCP SDK / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - board-model: the chat radius, the text limit, and the text and distance checks, shared by the server and the browser
  - sync-server: a chat store in memory with a rate limit, `POST /chat` and `GET /chat?after&x&y`, and a stateless `chat` push to browsers
  - canvas-web: a chat panel that sends from the view centre and shows messages within 1,000 canvas units of it. The scene reports its view centre.
  - agent-mcp: tools `send_chat` and `read_chat`
  - e2e: a browser test with two near browsers, one far browser, and an agent
- Dependency order: board-model, then sync-server, then canvas-web and agent-mcp, then e2e.
- Data ownership: sync-server owns chat messages, in memory only.
- Deployment: no migration and no Compose change.
- API versioning: the new routes join `/api/v1`. The change adds and breaks nothing.

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/agent-mcp/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In:
  - Text messages of 1 to 500 characters, each with a canvas point and a verified sender
  - A nearby filter with a radius of 1,000 canvas units
  - REST routes, the stateless push, the browser panel, and MCP tools
- Out: voice (row 22), direct messages, message edits and deletes, and chat on the event stream
- Deferred: none

## Assumptions
- A radius of 1,000 canvas units matches "near" on the board - impact if wrong: a later row tunes one constant
- Chat may end at a server restart - impact if wrong: a later row adds a table through an additive migration

## Risks
- A member floods the chat: likelihood medium, impact medium. Mitigation: 10 messages per 10 s per actor, and the 200-message cap.
- A person reads proximity as privacy: likelihood medium, impact medium. Mitigation: the panel states that every member may read chat.
- Chat text injects markup: likelihood low, impact high. Mitigation: React renders text only, and the server refuses control characters.

## Dependencies
- Upstream: rows 0000009 (presence) and 0000023
- Downstream: row 22 reuses the proximity radius for voice
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-store | ravintio-implement | Shared checks, the store, the rate limit, and the push |
| REQ-002 - chat-panel | ravintio-implement | Browser panel, push parsing, and the view centre |
| REQ-003 - chat-api | ravintio-implement | Two REST routes and the OpenAPI update |
| REQ-004 - chat-mcp | ravintio-implement | Two MCP tools over the routes |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 11 Dec 2026 @ 04:03 AM UTC
