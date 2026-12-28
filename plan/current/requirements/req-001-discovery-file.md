# REQ-001: The web app serves a discovery file

## Acceptance criteria

- AC-1: the document holds `apiVersion` `v1`, `apiUrl`, and `syncUrl`. The values come from `VITE_SYNC_URL` and `VITE_API_URL`, or the page host on port 1234 when empty.
- AC-2: nginx in the image serves `/.well-known/event-storming.json` as `application/json` with a 300 s cache and the policy headers. Caddy passes it through in the production stack.
- AC-3: the Vite dev and preview servers serve the same document. Preview adds the policy headers.
