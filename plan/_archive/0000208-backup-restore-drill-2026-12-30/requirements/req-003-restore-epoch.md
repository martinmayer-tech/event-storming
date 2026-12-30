# REQ-003: a restore that stale tabs can't undo

## Acceptance criteria

- AC-1: the server refuses a page that names an older epoch.
- AC-2: that page deletes its copy, reloads, and shows a notice once.
