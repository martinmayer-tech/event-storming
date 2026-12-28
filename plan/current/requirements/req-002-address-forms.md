# REQ-002: EVENT_STORMING_URL takes each address form

## Acceptance criteria

- AC-1: `event-storming.domain.com` and `sync.event-storming.domain.com` read as `https`, with or without the scheme.
- AC-2: `localhost:1234`, `127.0.0.1:1234`, `http://localhost:1234`, and `localhost:5173` read as `http`.
- AC-3: surrounding spaces and trailing slashes go.
- AC-4: an explicit `http://` stays refused for a public host, and the message names the variable only.
