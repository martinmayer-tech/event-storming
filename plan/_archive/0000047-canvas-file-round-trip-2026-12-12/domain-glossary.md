---
title: "Domain Glossary - Canvas file round trip"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.5"
---
# Domain Glossary - Canvas file round trip

**Feature:** 0000047-canvas-file-round-trip
**Version:** 0.24.5

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas file | The JSON file that **Export JSON** writes and **Import JSON** reads (ADR-0012) | canvas JSON | canvas-web, board-model |
| Round trip | An export followed by an import of the same file into a canvas | none | canvas-web |
| Byte bound | The largest file size, in bytes, that can still hold 5 MiB characters: 3 × the character limit | none | canvas-web |
