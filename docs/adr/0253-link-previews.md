---
title: "ADR 0253: Link previews through a guarded server fetch"
summary: "The sync server fetches a pasted web page through a guard. It refuses private, loopback, and link-local addresses on every hop. It pins each connection to the checked address and stops at 1 MB and 5 seconds. It keeps title, description, and site name as text, and stores the preview image as a board file."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0253 - Link previews through a guarded server fetch

**Feature:** 0000247-link-previews
**Component:** sync-server
**Decided by:** agent. The agent weighed the options below.
**Date:** 2027-01-02T11:30:10Z

## Context

Row 0000247 asks for a card with the page title, a short description, and an image. The server fetches it safely. A page can't read another site's HTML, because of CORS. A server fetch of an address that someone else chose is a server-side request forgery risk. An attacker could aim it at the cloud metadata service, the database, or Keycloak.

## Options

1. **Fetch in the browser.** CORS blocks most pages, and each viewer's browser would contact the site.
2. **Fetch on the server with a guard.** One fetch per card, and the card stores only text and a checked image.
3. **A third-party preview service.** It sends every board link to an outside company.

## Decision

The agent chose option 2.

- The route `POST /api/v1/canvases/{canvasId}/links` takes `url`, `x`, `y`, and optional `width`. It fetches the preview, adds a `link` item, and returns it. Viewers can't add one.
- The guard in `sync-server/src/linkFetch.ts`:
  - takes `http` and `https` only, on port 80 or 443, with no user name or password in the address
  - resolves the host and refuses it when any address is private, loopback, link-local, shared, multicast, reserved, or an IPv4 address mapped into IPv6
  - connects to the checked address only, through a custom `lookup`, so a second DNS answer can't swap it
  - follows at most three redirects by hand, and checks each new address in full
  - stops after 5 seconds in all, and after 1 MB of body
  - reads `text/html` and `application/xhtml+xml` only
  - sends no cookie and no token, and names itself with a plain user agent
- The parser reads `og:title`, `og:description`, `og:site_name`, and `og:image`, then `<title>` and the description meta. It decodes entities, drops tags, and keeps text only. No script, style, or markup reaches the item.
- Title keeps at most 200 code points, description 300, and site name 80, with control characters gone.
- The preview image goes through the same guard, with a 2 MB cap. The image checks of ADR-0252 then strip its metadata. It lands as a board file. The card draws it from the board's own store, so no viewer contacts the site.
- When the fetch fails, the card still lands, with the host as its title.
- No log holds the address. A refused address logs its reason code only.

## Consequences

- People and agents share a link as a card. The server never reaches an internal address.
- Every viewer sees the card with no request to the linked site.
- A preview takes up to 5 seconds before the card shows.
- A page that needs script to set its title shows the host name instead.
