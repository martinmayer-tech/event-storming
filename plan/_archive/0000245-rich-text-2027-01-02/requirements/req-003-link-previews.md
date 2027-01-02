---
title: "Requirement: REQ-003 - Link previews"
summary: "A pasted web address becomes a card with title, description, and image, fetched by a server guard that refuses private addresses on every hop."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Link previews

**Feature:** 0000247-link-previews
**Source:** US-003
**Priority:** must-have

## User Story

As a participant, I paste a web address, so that the board shows what the page is about.

## Functional Requirements
- A paste of one address, or the **Paste** field, calls the link route. The server fetches the page through the guard of ADR-0253 and adds a `link` item.
- The card shows the title, the description, the site, and the preview image from the board's own store. **Open link** opens the address in a new tab.
- A failed fetch still adds the card, with the host as its title.

## Acceptance Criteria
- [ ] AC-1: preview
  - Given a public page with `og:title` "Launch" and an `og:image`
  - When a person pastes its address
  - Then a card titled "Launch" shows the image
- [ ] AC-2: private address
  - Given the address `http://169.254.169.254/` or a host that resolves to 10.0.0.5
  - When the link route runs
  - Then the guard refuses it before it connects, and the card holds only the host
- [ ] AC-3: redirect
  - Given a public page that redirects to `http://127.0.0.1/`
  - When the link route runs
  - Then the guard refuses the second hop

## Dependencies
- ADR-0253

## Input Validation

- [ ] Input source: the link route body
- [ ] Allowed character pattern: an `http` or `https` address with no user name or password
- [ ] maximum length: 2,048 characters
- [ ] Failure behaviour: 400 `invalid-body` for a bad address, and a card with the host for a failed fetch
- [ ] Logging policy: no log holds the address
