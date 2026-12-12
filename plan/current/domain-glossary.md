---
title: "Domain Glossary - Tutorial progress rate limit"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.18.0"
---
# Domain Glossary - Tutorial progress rate limit

**Feature:** 0000035-tutorial-progress-rate-limit
**Version:** 0.18.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Progress write limit | 20 `PUT /tutorial-progress` calls per person and canvas in a sliding 10 s window (ADR-0049) | write limit | sync-server |
| Sliding window | The span of time before each call in which the limiter counts earlier calls | window | sync-server |
| Retry wait | The 10 s the browser waits after a 429 before it sends the latest record | none | canvas-web |
