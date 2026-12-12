---
title: "Domain Glossary - Production voice relay"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.24.0"
---
# Domain Glossary - Production voice relay

**Feature:** 0000033-turn-production
**Version:** 0.24.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Production override | The Compose file `deploy/coturn/compose.production.yml`, read after the base file (ADR-0046) | override | Compose, e2e |
| TURN settings | The five environment variables the override requires: `TURN_SECRET`, `TURN_EXTERNAL_IP`, `TURN_REALM`, `TURN_TLS_DIR`, and `TURN_URLS` | settings | Compose |
| Peer blocklist | The `--denied-peer-ip` ranges that coturn refuses to relay to | denied peers | Compose |
