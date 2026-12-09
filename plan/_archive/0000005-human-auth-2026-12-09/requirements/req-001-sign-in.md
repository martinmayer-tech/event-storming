---
title: "Requirement: REQ-001 - Sign-in"
summary: "canvas-web signs a visitor in through Keycloak, renews the token, and signs the visitor out."
status: "active"
version: "0.5.0"
---
# Requirement: REQ-001 - Sign-in

**Feature:** 0000005-human-auth
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I sign in through the identity provider and sign out again, so that only known people reach a canvas.

## Functional Requirements
- Component: canvas-web, with the Keycloak realm under `deploy/keycloak/` and the `keycloak` Compose service.
- canvas-web uses oidc-client-ts 3.5.0 with the authorisation code flow and PKCE. The public client id is `canvas-web`.
- canvas-web reads `VITE_OIDC_AUTHORITY` and `VITE_OIDC_CLIENT_ID`. The redirect URI ends in `/auth/callback`.
- An unsigned visitor to `/` or `/c/{canvasId}` goes to the Keycloak sign-in page. After sign-in, canvas-web returns the visitor to the canvas they asked for.
- A user menu shows the `preferred_username` claim and a **Sign out** button.
- **Sign out** ends the Keycloak session through the end-session endpoint. The browser then lands on the Keycloak sign-in page.
- oidc-client-ts renews the access token before expiry with automatic silent renew through the refresh token.
- canvas-web passes the current access token to the Hocuspocus provider as `token`.
- Test: Vitest unit tests cover the auth module with a stubbed `UserManager`. Playwright signs in a test user through Keycloak.

## Acceptance Criteria
- [ ] AC-1: Sign-in opens the canvas
  - Given an unsigned visitor and a running Keycloak with the test realm
  - When the visitor opens `/c/{canvasId}` and signs in as a test user
  - Then canvas-web shows the canvas at `/c/{canvasId}`
  - And the user menu shows the user's preferred username
- [ ] AC-2: Sign out ends the session
  - Given a signed-in user on a canvas
  - When the user selects **Sign out** in the user menu
  - Then the browser shows the Keycloak sign-in page
  - And a reload of the canvas URL asks for sign-in again
- [ ] AC-3: The token renews before expiry
  - Given a signed-in user and a realm with a short access token lifespan
  - When the access token nears its expiry
  - Then canvas-web holds a new access token with a later expiry
  - And the user stays on the canvas without a sign-in page

## Dependencies
- Keycloak 26.4 in Docker Compose and in the CI jobs, with the realm file under `deploy/keycloak/`
- REQ-002 checks the token that this requirement obtains

## Input Validation

- [ ] Input source: the `code` and `state` query parameters on `/auth/callback`, and the ID token claims
- [ ] Allowed character pattern: oidc-client-ts checks `state` against its stored value. The menu renders `preferred_username` as React text, never as HTML.
- [ ] maximum length: the menu truncates the username at 64 characters
- [ ] Failure behaviour: a failed callback shows an access message with a **Sign in again** link
- [ ] Logging policy: the browser console never shows a token or an authorisation code
