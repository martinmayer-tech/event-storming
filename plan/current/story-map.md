---
title: "Story Map - 0000033-turn-production"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000033-turn-production

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Prepare | Get a certificate for the TURN host name | none | gap: out of scope |
| Prepare | Set the TURN settings | US-001 | REQ-001 |
| Start | Start Compose with the override | US-001 | REQ-001 |
| Start | Miss a setting and get a refusal | US-002 | REQ-002 |
| Use | Browsers get `turns:` URLs and relay through coturn | US-001 | REQ-001 |
| Renew | Replace the certificate and restart coturn | none | gap: out of scope |

## Gaps

- Certificate issue and renewal: the brief leaves them to the operator.
