---
title: "Backlog Entry: 0000213 - Show the product version"
summary: "Show the product version and commit on every board page and the home page, answer it from the sync server, and give it to agents."
status: "open"
priority: "high"
theme: "ui"
---
# Backlog Entry: 0000213 - Show the product version

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

The human looked for the version on the live server at 0.58.0 and couldn't find it. The page shows no version, the page's `package.json` says 0.1.0, and the sync server reports none. An operator can't check a deploy, and an agent can't tell which server it talks to.

## Suggested Action

- Bake the product version from `product.yml` and the short commit into the page at build time. Show them in the board menu and at the foot of the home page.
- Add a public `GET /api/v1/version` route to the sync server.
- Give the version to agents through an existing MCP tool.
- Add the curl check to "Check the deployment" in `deploy/server/README.md`.
