---
title: "Domain Glossary - Lone surrogate storage"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.39"
---
# Domain Glossary - Lone surrogate storage

**Feature:** 0000084-lone-surrogate-storage
**Version:** 0.24.39

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Lone surrogate | A UTF-16 code unit from U+D800 to U+DFFF with no partner. It encodes no character, and PostgreSQL cannot store it as text. | unpaired surrogate | sync-server |
