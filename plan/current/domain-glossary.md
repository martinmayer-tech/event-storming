---
title: "Domain Glossary - Event stream expiry test"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.18.4"
---
# Domain Glossary - Event stream expiry test

**Feature:** 0000049-event-stream-expiry-test
**Version:** 0.18.4

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Token life | The time from signing to the `exp` claim, which counts whole seconds | none | sync-server tests |
| Late signing | Signing at least 900 ms into a clock second, the worst case for token life | none | sync-server tests |
