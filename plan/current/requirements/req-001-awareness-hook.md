# REQ-001: The sync server relays cursors and edits within checked limits

## Acceptance criteria

- AC-1: the awareness hook keeps a `heartbeat` number, a `cursor` point in board units, and an `editing` field with sticky ids and a mode. It drops every other field and any field of a bad shape or size.
- AC-2: the hook stamps each kept state with the verified name and id of its connection. It stamps an edit with the server time it began.
- AC-3: the forged-id check stays, and each connection may send 40 awareness updates in 10 s.
- AC-4: the server keeps the edits of each canvas as locks. A lock ends when the edit ends, the connection closes, or 12 s pass with no update.
