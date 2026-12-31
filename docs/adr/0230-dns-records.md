---
title: "ADR 0230: One A record and five CNAME records"
summary: "The guides ask for one A record for the domain and five CNAME records to it, as the live DNS has. A rebuild on a new address then changes one record. The Terraform files still make six A records."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0230 - One A record and five CNAME records

**Decided by:** agent. The human stated the live records and asked for the guides to match them.
**Date:** 2026-12-31

## Context

The server guide asked for six `A` records. The live DNS has one `A` record at a 300-second TTL. `sync`, `auth`, `turn`, `chat`, and `media` are `CNAME` records to the domain.

## Decision

- The server guide asks for one `A` record with a 300-second TTL, and five `CNAME` records to the domain.
- A rebuild on a new address changes only the `A` record.
- `deploy/aws` and `deploy/ovh` still make six `A` records. The rebuild step names that case.

## Alternatives Considered

| Alternative | Why rejected |
|-------------|--------------|
| Change the Terraform to make `CNAME` records | It replaces records that exist, and the human asked for no Terraform change. |
| Leave the guide with six `A` records | A rebuild then asks for five changes that the live setup doesn't need. |

## Consequences

- A rebuild of the live server changes one record.
- A Terraform user with six `A` records changes all six.

## Related ADRs

- ADR-0227 - extends
