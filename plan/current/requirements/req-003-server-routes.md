# REQ-003: Team token routes, board creation, and sticky batches

## Acceptance criteria

- AC-1: Owners and Admins list, issue, and revoke agent tokens under `/api/v1/team/agent-tokens`. Members and agents get 403.
- AC-2: revoking a token closes its Yjs connections and event streams on each of its boards within 1 second.
- AC-3: a team token creates a board that its issuer owns. It works only there, and never with owner rights.
- AC-4: `POST /sticky-batches` adds a batch in one update, counts one write per 20 stickies, and keeps the cap.
- AC-5: the OpenAPI document and the agent API guide list every new route.
