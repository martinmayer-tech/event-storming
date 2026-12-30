# Security Report - 0000198-export-snapshots

## Findings

None open.

## Checks

- Every snapshot route runs through the canvas route table, so the token, canvas, and role checks match the live routes. A viewer save gets 403 `read-only`.
- A delete needs the owner, or the subject that saved the snapshot. Another editor gets 403 `forbidden`.
- Only a person reads the raw Yjs state. An agent token gets 403 `forbidden` there, and reads the JSON board, picture, report, and canvas file instead.
- A snapshot leaves out the ballots of an unrevealed vote and the reactions while they hide. A reader can't learn from a snapshot what the board hid at the save.
- A snapshot never holds awareness state, so no cursor, outline, or lock of ADR-0209 reaches storage.
- The list and the push name the saver by kind and display name only. Neither sends the saver's subject.
- Snapshot ids must be UUIDs, and the compare query takes exactly one `from` and one `to`. Anything else gets 400 `invalid-query`. All SQL takes values as parameters.
- A save body holds at most 1 KiB. A state holds at most 8 MiB, and a canvas at most 50 snapshots, under a transaction advisory lock. The table checks repeat both caps.
- The image route of a snapshot shares the live image route's limit of 10 images a minute per caller.
- The MCP tools mark snapshot names and sticky text as untrusted data. The app renders names and text as text, never as HTML. The pictures load as SVG images, which run no script.
- No new dependency.

## Residual risk

- Each snapshot keeps the `people` root with display names, and a snapshot outlives a person's removal from the board. A canvas delete removes it, and the owner can delete any snapshot.
- 50 snapshots of 8 MiB could hold about 400 MiB for one canvas. The cap on canvases per owner bounds the total.

## Overall risk

Low. No critical, high, or medium finding.
