---
title: "Requirement: REQ-001 - Agent tokens"
summary: "The canvas owner issues, lists, and revokes named agent tokens with a role, and revocation closes every open connection within 1 s."
status: "active"
version: "0.7.0"
---
# Requirement: REQ-001 - Agent tokens

**Feature:** 0000007-agent-api
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, I issue and revoke named agent tokens with a role, so that I control what each agent may do.

## Functional Requirements
- Components: sync-server for the token table, store, checks, and owner routes. canvas-web for the **Agents** section of the **Share** panel.
- A token secret is `esa_` plus 43 base64url characters from 32 random bytes.
- sync-server stores only the SHA-256 hash of the secret in table `agent_tokens`. Migration `003_agent_tokens.sql` adds the table.
- The create route returns the secret once. No later response and no log line holds the secret or the hash.
- Owner routes:
  - `GET /api/v1/canvases/{id}/agent-tokens` lists the tokens of the canvas.
  - `POST /api/v1/canvases/{id}/agent-tokens` issues a token and returns 201.
  - `DELETE /api/v1/canvases/{id}/agent-tokens/{tokenId}` revokes a token and returns 204.
- Only the owner, signed in through OIDC, may call the owner routes. An agent token gets 403 `human-only`. Another member gets 403 `not-owner`.
- The create body is `{name, role, expiresInDays?}`:
  - `name` holds 1 to 64 characters.
  - `role` is `editor` or `viewer`.
  - `expiresInDays` is an integer from 1 to 365. It defaults to 90.
- A bad create body gets 400 `invalid-body`.
- A canvas holds at most 20 active tokens. The 21st create gets 409 `token-limit`. Expired and revoked tokens do not count.
- The list returns `id`, `name`, `role`, `createdBy`, `createdAt`, and `expiresAt` for each active token. It never returns the secret or the hash.
- An expired token, a revoked token, an unknown token, or a token for another canvas gets 401 `invalid-token`.
- Agent tokens work on every `/api/v1` canvas route of REQ-002 and REQ-003, and on the Yjs sync endpoint. The token role applies. A viewer token joins the Yjs endpoint read-only.
- Revocation closes every open connection of the token within 1 s. That covers Yjs connections and event streams. The next request with the token gets 401 `invalid-token`.
- Tokens and revocations survive a server restart.
- The server logs each issue and each revocation by token id.
- The **Agents** section shows the owner the token list, an **Add agent** control with name and role, and a **Revoke** control per token.
- After a create, the section shows the secret once with a **Copy** control. Closing the dialog drops the secret from the page.
- A member who is not the owner does not see the **Agents** section.
- Test: Vitest integration tests in sync-server cover the routes, the limit, expiry, restart, and revocation. Vitest unit tests cover the section. Playwright covers issue and revoke.

## Acceptance Criteria
- [ ] AC-1: The owner issues and lists a token
  - Given a canvas with no agent tokens and its owner signed in through OIDC
  - When the owner calls `GET .../agent-tokens`
  - Then the response is 200 with body `[]`
  - And when the owner posts `{"name": "Summariser", "role": "editor"}`, the response is 201 with a secret that matches `^esa_[A-Za-z0-9_-]{43}$`
  - And `expiresAt` falls 90 days after `createdAt`, and the `agent_tokens` row holds the SHA-256 hash and never the secret
  - And a later list holds one entry with no secret and no hash field
- [ ] AC-2: Only the owner manages tokens, up to 20
  - Given a canvas with 20 active agent tokens
  - When the owner posts a 21st token
  - Then the response is 409 `token-limit`
  - And an editor member gets 403 `not-owner` and an agent token gets 403 `human-only` on all three owner routes
  - And a member who is not the owner sees no **Agents** section in the **Share** panel
- [ ] AC-3: Revocation closes connections and survives a restart
  - Given an editor token with an open Yjs connection and an open event stream
  - When the owner revokes the token
  - Then both connections close within 1 s
  - And the next REST request with the token gets 401 `invalid-token`
  - And after a server restart the token still gets 401 `invalid-token`, while an unrevoked token still works

## Dependencies
- 0000005-human-auth: the OIDC token check (ADR-0013), roles and membership (ADR-0014), and the sharing API (ADR-0015)
- REQ-002 and REQ-003 accept agent tokens through the same check

## Input Validation

- [ ] Input source: the `Authorization: Bearer` header, the `?token=` query parameter, the Hocuspocus `token` field, and the create body
- [ ] Allowed character pattern: a token `^esa_[A-Za-z0-9_-]{43}$`. A name of any printable Unicode characters with no control characters.
- [ ] maximum length: token 47 characters, name 64 characters, body 4,096 bytes
- [ ] Failure behaviour: a bad token gets 401 `invalid-token`. A bad create body gets 400 `invalid-body`.
- [ ] Logging policy: the log shows the token id, the canvas id, and the event. It never shows the secret or the hash.
