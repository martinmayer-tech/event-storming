---
title: "Domain Glossary - Text limits in code points"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.18"
---
# Domain Glossary - Text limits in code points

**Feature:** 0000063-text-length-code-points
**Version:** 0.24.18

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Code point | One Unicode character, as `Array.from` counts it. An emoji outside the basic plane is one code point. | character | agent-mcp, canvas-web |
| UTF-16 unit | One element of a JavaScript string, as `length` counts it. An emoji outside the basic plane is two units. | none | agent-mcp, canvas-web |
