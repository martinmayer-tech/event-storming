---
title: "Risk Register - Human sign-in and canvas access"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.5.0"
---
# Risk Register - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A forged or expired token opens a canvas | low | high | jose checks signature, issuer, audience, and expiry. Tests cover each refusal. | open |
| R-002 | security | A removed member keeps an open connection | medium | high | The server closes that member's connections on removal and at token expiry | open |
| R-003 | security | A viewer writes through a modified client | medium | medium | Hocuspocus `readOnly` drops the viewer's updates on the server | open |
| R-004 | security | An invite reaches the wrong account through an unverified email | low | high | The server converts an invite only when `email_verified` holds | open |
| R-005 | security | Test user passwords and the Keycloak admin default sit in the repo | high | low | Test-only realm, ports bound to 127.0.0.1, and a README warning | accepted |
| R-006 | security | Another web page in the browser reaches the sync server | medium | medium | `ALLOWED_ORIGINS` on the upgrade and on the API | open |
| R-007 | operational | Keycloak start-up adds 20 to 40 s to CI jobs and a new failure point | high | low | Start it first and wait on its health endpoint | open |
| R-008 | technical | Sign-in steps add noise to the perf suite | medium | medium | Sign in before the timed steps. Node clients use the password grant. | open |
| R-009 | technical | Two users open a new canvas at once and both claim it | low | medium | `INSERT ... ON CONFLICT DO NOTHING` picks one owner | open |
| R-010 | compliance | Member email addresses now persist in PostgreSQL | medium | low | Store only subject, email, and role. Removal deletes the row. | open |
| R-011 | technical | The key set fetch fails when Keycloak is down | medium | medium | jose caches keys. A failed check refuses the connection and logs it. | open |
| R-012 | technical | The Docker Hub image drifts from the `quay.io` release | low | low | Pin the 26.4 tag. Assumption recorded at likelihood medium. | open |
