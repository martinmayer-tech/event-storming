# REQ-002: The server lists a person's canvases

The home page needs every canvas a person can open, with enough to draw a card.

## Acceptance criteria

- AC-1: `GET /api/v1/canvases` lists each canvas the caller belongs to, with its name, the caller's role, the phase, and the last change.
- AC-2: the list holds only canvases the caller can open. It adds each pending invite to the caller's verified email, marked as invited.
- AC-3: the route needs a signed-in person. A missing or bad token gets 401, an agent token gets 403, and a foreign origin gets 403.
- AC-4: a read of a canvas leaves its change time as it was.

## Out of scope

Paging past 1,000 canvases. Sorting by anything but the last change.
