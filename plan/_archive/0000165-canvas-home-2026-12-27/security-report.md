# Security Report - 0000165-canvas-home

## Findings

None. The change adds two routes, one column set, and a page. Each route keeps the existing sign-in and per-canvas access checks.

- `GET /api/v1/canvases` lists only canvases the caller belongs to, and invites to the caller's verified email. It refuses agent tokens and foreign origins, and it counts against the call limiter.
- The name routes run through the same access check as the phase route. A viewer and a viewer token can't write. The Yjs update check refuses a bad name from a forged client.
- The name rule refuses control characters, line separators, and bidi controls, so a name can't break a log line or reverse the text around it.
- React escapes the name on the page. The MCP tools mark the name as untrusted text, because any editor can set it.
- A denied board shows the heading "Canvas", so a person without access never sees the name.
- The list query takes every value as a parameter and holds at most 1,000 rows.

## Overall risk

Low. No critical, high, or medium finding.
