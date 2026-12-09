---
title: "Scope - Human sign-in and canvas access"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.5.0"
---
# Scope - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0

## In Scope

- Keycloak 26.4 in Docker Compose and in CI, with an imported test realm (ADR-0013).
- Sign-in, sign-out, and token renewal in canvas-web through oidc-client-ts.
- A token check on every WebSocket connection and API call, and closure at token expiry.
- Roles owner, editor, and viewer, stored in PostgreSQL through migration 002 (ADR-0014).
- Owner on first open, invites by email, role changes, and member removal.
- A REST sharing API under `/api/v1` with an OpenAPI 3.1 spec (ADR-0015).
- An origin allowlist for the WebSocket and the API (backlog 0000012).
- A **Share** panel, a user menu, a read-only mode for viewers, and access messages.
- Sign-in through Keycloak in the end-to-end and performance suites.
- The fix for the flaky `import-sync.test.ts` from the baseline.

## Out of Scope

- Agent tokens and the agent API (row 0000007).
- A page that lists a user's canvases, and canvas names.
- Email delivery of invitations. The owner tells the invitee the canvas link.
- Ownership transfer and a second owner.
- A production identity provider and production realm settings.

## Deferred

- Server-side validation of each Yjs update (backlog 0000013). It blocks safe agent writers, so row 0000007 takes it.
- An availability target for the sync server and Keycloak. It blocks an availability SLO until a production deployment exists.
