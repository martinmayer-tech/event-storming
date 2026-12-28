# REQ-002: Server rules, the self message, and the workshop route

## Acceptance criteria

- AC-1: only an owner changes the workshop root. A person changes only their own ballot and pins, and an owner may clear any ballot. No client changes the people root.
- AC-2: each connection receives a self message with its subject, name, and role. The server writes the verified name to the people root.
- AC-3: the server relays a follow-view message from the narrator the workshop root names, to every other connection of the canvas, within a rate limit.
- AC-4: the sticky routes take `validated` and `resolved`, and a REST create records the caller as the author.
- AC-5: `GET /canvases/{id}/workshop` gives the step, the timer, the vote, and the progress. It lists results only after the reveal.
