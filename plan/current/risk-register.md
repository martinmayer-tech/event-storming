---
title: "Risk Register - Rich content"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Rich content

**Feature:** 0000245-rich-text
**Version:** 0.69.0

**Overall Risk Level:** high

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A link preview reaches an internal address through DNS, a redirect, or an IP literal | medium | high | The guard checks every resolved address, pins the connection, and checks each hop | open |
| R-002 | security | An upload runs as a page in a browser | low | high | `nosniff`, a sandbox policy, attachment disposition, and magic-byte checks for images | open |
| R-003 | security | Item text draws as markup or a script link | low | high | Tagged runs on a 2D canvas, escaped tags, and links limited to three schemes | open |
| R-004 | operational | Uploads grow the database and each backup | medium | medium | 10 MB a file and 200 MB a canvas | open |
| R-005 | technical | Large images slow the board | medium | medium | The page scales each image to at most 2,048 pixels | open |
| R-006 | operational | A page at 0.69.0 adds a table on a server at 0.64.0, which refuses it | high | medium | The live server updates with `deploy/server/update.sh` first | open |
| R-007 | compliance | Photos carry location data onto a shared board | medium | medium | The server strips EXIF and XMP before it stores an image | open |
| A-001 | technical | A whole-table write on each cell edit loses little | medium | low | Each edit reads the current cells first | open |
