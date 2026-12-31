---
title: "Story Map - 0000226-sre-safe-ops"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000226-sre-safe-ops

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Update | Check the proximity service against the new version | US-001 | REQ-001 |
| Update | Save a backup and note the running commit | US-001 | REQ-001 |
| Update | Start the new version and check it | US-001 | REQ-001 |
| Update | Go back to the old version on a failed check | US-001 | REQ-001 |
| Update | Update the proximity service | none | gap: out of scope |
| Rebuild | Create the server and copy the settings file | US-002 | REQ-002 |
| Rebuild | Fetch the newest backup from Azure | US-002 | REQ-002 |
| Rebuild | Drill, restore, start, and check the app | US-002 | REQ-002 |
| Back up | Save and drill a backup every hour | US-003 | REQ-003 |
| Back up | Keep hourly and daily backups, and copy each one to Azure | US-003 | REQ-003 |
| Back up | Alert when the newest backup is too old | US-003 | REQ-003 |

## Gaps

- The proximity service updates from its own guide in its own repository.
