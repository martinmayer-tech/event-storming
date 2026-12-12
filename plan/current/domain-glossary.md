---
title: "Domain Glossary - NUL text in stored records"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.20"
---
# Domain Glossary - NUL text in stored records

**Feature:** 0000065-nul-text-refused
**Version:** 0.24.20

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| NUL character | The code point U+0000, which PostgreSQL text and jsonb refuse | U+0000 | sync-server |
| Replacement character | The code point U+FFFD, which stands in for a NUL in an excerpt | U+FFFD | sync-server |
