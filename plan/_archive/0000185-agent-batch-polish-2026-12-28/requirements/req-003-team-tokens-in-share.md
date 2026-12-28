# REQ-003: Team tokens in the Share panel

## Acceptance criteria

- AC-1: `GET /api/v1/canvases/{canvasId}/team-tokens` lists the active team tokens that work on the board to any member, with no secret and no canvas token.
- AC-2: a non-member gets 403 `not-member`, an agent token 403 `human-only`, and an unknown board 404.
- AC-3: the Share panel lists the team tokens read-only. Team Owners and Admins get a link to the **Agent tokens** page. A board with no team token shows no section.
