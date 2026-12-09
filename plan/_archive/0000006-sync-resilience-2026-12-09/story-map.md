---
title: "Story Map - 0000006-sync-resilience"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000006-sync-resilience

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Edit through an outage | See the link state change to reconnecting or offline | US-001 | REQ-001 |
| Edit through an outage | Keep adding, editing, moving, and deleting stickies while offline | US-001 | REQ-001 |
| Edit through an outage | See the count of unsynced changes | US-001 | REQ-001 |
| Edit through an outage | Reconnect fast when the browser reports the link back | US-001 | REQ-001 |
| Edit through an outage | Renew an expired token before the reconnect | US-001 | REQ-001 |
| Edit through an outage | See offline edits merge with the edits of others | US-001 | REQ-001 |
| Keep edits across a reload | Store the canvas locally after the first sync | US-002 | REQ-002 |
| Keep edits across a reload | Reload or reopen the tab and see unsynced edits again | US-002 | REQ-002 |
| Keep edits across a reload | Open a canvas while the server is unreachable | US-002 | REQ-002 |
| Keep edits across a reload | Clear local copies on sign-out or on a `forbidden` refusal | US-002 | REQ-002 |
| Keep edits across a reload | Sign in while the identity provider is unreachable | none | gap: out of scope |
| Keep edits across a reload | Load the app itself with no network | none | gap: out of scope |
| Collaborate at scale | See each change from 19 others within 200 ms at p95 | US-003 | REQ-003 |
| Collaborate at scale | See changes arrive within the target when all 20 add at once | US-003 | REQ-003 |
| Collaborate at scale | Fail the CI build when p95 reaches 200 ms | US-003 | REQ-003 |
| Prove convergence | Run a seeded test with reordered, dropped, and duplicated updates | US-004 | REQ-004 |
| Prove convergence | Reproduce a failure from its printed seed | US-004 | REQ-004 |
| Prove convergence | Read the documented merge rules | US-004 | REQ-004 |
| Prove convergence | Choose a winner for a conflicting edit | none | gap: out of scope |

## Gaps

- Sign-in while the identity provider is unreachable: the brief puts it out of scope. A page needs a signed-in session before it reads a local copy.
- Load the app with no network: the brief puts a service worker out of scope. A page loaded while the server alone is down still shows its local copy.
- Conflict choices for the user: the brief keeps the Yjs merge rules. The docs state the rules instead.
