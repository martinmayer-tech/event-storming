---
title: "Backlog Entry: 0000201 - Agent token status, renewal, and rotation"
summary: "The token lists hide expired tokens and offer only revoke. People want to see every token's status and expiry date, regenerate an expired token, and rotate an active one, for board and team tokens alike."
status: "open"
priority: "high"
theme: "agents"
---
# Backlog Entry: 0000201 - Agent token status, renewal, and rotation

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

The server lists only tokens that are active and not revoked. An expired token disappears from the Share panel and the **Agent tokens** page. An agent that uses it then fails with `401 invalid-token`, and nothing in the app explains why. The only fix is to issue a new token and copy it into the agent's settings by hand. An active token offers revoke but no rotation, so a person who wants a fresh secret must revoke and then reissue it.

## Suggested Action

- List expired tokens alongside active ones, in the Share panel for board tokens and on the **Agent tokens** page for team tokens.
- Show each token's status (active, expiring soon, or expired) and its expiry date. An expired token shows the date it expired.
- Offer **Regenerate** on an expired token. It issues a new secret with the same name, role, scope, and boards, and asks for a new expiry.
- Offer **Revoke** and **Rotate** on an active token. Rotate issues a new secret with the same settings and ends the old one.
- Show a new secret once, as issuing does now, and keep the stored token a hash.
- Keep revoked tokens out of the lists, or show them in a separate collapsed group.
- Apply the same rules and controls to board tokens and team tokens.
