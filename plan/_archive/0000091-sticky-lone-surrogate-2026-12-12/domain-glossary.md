---
title: "Domain Glossary - Sticky lone surrogate"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.46"
---
# Domain Glossary - Sticky lone surrogate

**Feature:** 0000091-sticky-lone-surrogate
**Version:** 0.24.46

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Lone surrogate | A UTF-16 surrogate code unit without its pair. UTF-8 cannot hold it, so Yjs writes U+FFFD. | unpaired surrogate | board-model, sync-server |
