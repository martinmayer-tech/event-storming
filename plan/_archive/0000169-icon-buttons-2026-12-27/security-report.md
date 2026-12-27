# Security Report - 0000169-icon-buttons

## Findings

None open.

## Checks

- The home page calls the existing `PUT /api/v1/canvases/{canvasId}/name` route with the person's own token. The route checks the role and the name as before (ADR-0181).
- The canvas id goes into the path through `encodeURIComponent`, and the name goes in a JSON body.
- The page offers the rename only to an owner or an editor, and the server still refuses a viewer.
- The tooltip writes its text with `textContent`, so a name with markup shows as text.
- The bundle holds the icons as fixed paths. No data reaches them.
- The page keeps its content security policy. Chromium ran the board and the home page under it with no blocked request.

## Overall risk

Low. No critical, high, or medium finding.
