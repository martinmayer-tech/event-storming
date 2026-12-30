# Security Report - 0000192-mcp-bundle-7-gaps

## Findings

None open.

## Checks

- The new route `POST /pivotal-events` needs write access, as `POST /stickies` does. A viewer or a viewer token gets 403 `read-only`. It takes one write from the call limit.
- The route parses its body with the sticky text and note rules, refuses unknown fields, and bounds `x` and `y`. A bad `after` gets 404 or 400 and writes nothing.
- The sticky `event` field holds only a UUID. The update check refuses any other value, and readers drop one.
- The `moves` root sits on the allowlist of roots. Each record holds fixed fields with finite numbers and UUIDs, at most 20,550 places, and the board keeps 20 records.
- Only the server's REST writes add or change a move record. A live connection may only delete one, so no client can forge moves for another person's undo.
- An undo moves back only objects that still sit where the batch put it, so it never undoes a later person's move.
- The change adds no dependency.

## Residual risk

- A record of a tidy on a full board holds about 20,000 places, near 1.5 MB in the document. The cap of 20 records bounds the total.

## Overall risk

Low. No critical, high, or medium finding.
