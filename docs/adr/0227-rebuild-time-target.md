---
title: "ADR 0227: A new server rebuilds within 60 minutes"
summary: "The recovery time target is 60 minutes from the decision to rebuild to people editing again. rebuild.sh gets 20 of them from cold images, and a CI rehearsal times it."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0227 - A new server rebuilds within 60 minutes

**Decided by:** agent. The human set the twenty-first goal on 2026-12-30 and named no number for the rebuild. The agent chose the target.
**Date:** 2026-12-31

## Context

A lost server came back only through the setup guide and the Azure restore guide, step by step. Nothing timed it. The Azure copies hold no drill records, so a restore on a new server warned and checked nothing.

## Options

1. 60 minutes in all, with 20 for the script. Chosen.
2. 4 hours, a common target for internal tools. Rejected, because a workshop of a few hours would lose its whole session.
3. 15 minutes. Rejected, because ordering a server and moving the DNS alone can take longer, and only a standby server would meet it.

## Decision

- The recovery time target is 60 minutes, from the decision to rebuild until people edit again. It pairs with the data-loss limit of one hour (ADR-0228).
- The budget:
  - 30 minutes for the human steps: order the server, run `prepare.sh`, move the DNS, clone the repository, and copy the settings file
  - 10 minutes to fetch and decrypt the newest backup from Azure
  - 20 minutes for `rebuild.sh`
- `deploy/server/rebuild.sh [backup]` refuses a database that holds canvases. It creates the folders of the settings, builds every image, and drills the backup when it has no passed record. It restores both databases before Keycloak first starts, starts the stack, and checks the version answer, the public addresses, and the count of canvases.
- CI job "Update and rebuild rehearsal" removes the stack's volumes, images, and build cache. It keeps only the settings file and the backups. It fails when `rebuild.sh` takes over 20 minutes.
- Voice and chat come back when the proximity service installs from its own guide. CI job "Joint install" times that install within its 15-minute limit.

## Consequences

- A lost server has one tested command, and CI proves it on every pull request that touches the app.
- The target holds only while DNS records use a short time to live. The guide asks for 300 seconds.
- The rehearsal adds a CI job of about 20 minutes.

## Revision

2026-12-31: the short time to live matters for one record, the domain's `A` record. A rebuild changes only that record, because the other five names are `CNAME` records to the domain (ADR-0230).
