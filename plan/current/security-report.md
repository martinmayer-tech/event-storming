# Security Report - 0000173-pivotal-events

## Findings

None open.

## Checks

- Every new route checks the token, canvas, and role as the sticky routes do. A viewer or a viewer token gets 403 `read-only` on a write.
- The sync server checks every change to the new roots against the field rules and the caps before the live document changes. A client can't store a bad lane, frame, or connector, or pass a cap.
- Names follow the canvas name rule, so no control, bidi control, or lone surrogate character reaches another client.
- The REST bodies take only the known keys, with the 8,192-byte body limit of the sticky routes.
- The canvas file import checks the caps before any write, and skips held ids and connectors with a missing end.
- Lane, frame, and pivotal names draw as PixiJS text, and the panels render them as text, never as HTML.
- The MCP tools mark names from the canvas as untrusted data, as the other tools do.
- The change adds no dependency and no script or style source, so the content security policy holds.

## Overall risk

Low. No critical, high, or medium finding.
