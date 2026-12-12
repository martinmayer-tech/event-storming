---
title: "Domain Glossary - Storage error codes"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.18.1"
---
# Domain Glossary - Storage error codes

**Feature:** 0000038-storage-error-codes
**Version:** 0.18.1

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| `storage-error` | The log event a store writes when a query fails. It holds the canvas id and the pg code only. | none | sync-server |
| pg code | The five-character SQLSTATE or the Node.js error code on a failed query | error code | sync-server |
