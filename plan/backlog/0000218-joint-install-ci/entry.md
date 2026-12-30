---
title: "Backlog Entry: 0000218 - A CI job for the joint install with the proximity service"
summary: "CI installs the app's server files and the proximity service's files at the pin together, as both guides say, and checks sign-in, a ticket, a space, and chat through Caddy."
status: "open"
priority: "high"
theme: "quality"
---
# Backlog Entry: 0000218 - A CI job for the joint install with the proximity service

**Source feature:** 0000209-proximity-realm-and-ci-limits

**Source phase:** none (human request)

**Deferral source:** human request on 2026-12-30

**Date filed:** 2026-12-30

---

## Problem

No CI job runs this repository's server files together with the proximity service's own deploy files. The production rehearsal starts the server without the service. `proximity-full-path.spec.ts` starts the service from the dev Compose file, with no Caddy. The proximity repository rehearses against a stub of the app. So a change on either side could break the install on a real server while CI passes.

## Suggested Action

- Script the steps of "Turn on voice and chat" in `deploy/server/README.md`, with the proximity guide's "Install" at the pin.
- Start the service from the cached image of the pin, and keep the job within 15 minutes.
- Check sign-in, a ticket from the sync server, a space, and a chat message through Caddy with local TLS.
- Check the 401 and 404 answers of the guides, and that ports 7880 and 1300 stay closed.
- Fix any step of the app guide that a script can't follow. List the steps of the proximity guide that need a change in that repository.
