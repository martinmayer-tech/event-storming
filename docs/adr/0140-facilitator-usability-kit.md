---
title: "ADR 0140: Facilitator usability kit"
summary: "A docs kit lets the human run usability sessions, and a test keeps the script in step with the tutorial."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0140 - Facilitator usability kit

**Feature:** 0000125-facilitator-usability-kit
**Decided by:** agent
**Date:** 2026-12-16T21:10:32Z

## Context

The eighth goal asks to prepare usability testing with real facilitators. The agent cannot recruit or meet people. The human runs the sessions.

## Decision

- `docs/usability/` holds a test plan, a session script, and a findings template.
- A round runs five moderated, remote think-aloud sessions of 60 minutes, with the moderator as the second person on the canvas.
- The script names each tutorial step id. A canvas-web Vitest test fails when an id in `TUTORIAL_STEPS` is missing from the script.
- Notes use participant codes. Names, emails, and recordings stay outside the repo.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Unmoderated sessions with a survey tool | Scales to more people | No follow-up questions, and a new external service | Five moderated sessions find most faults |
| An in-app feedback form | Collects data in place | Stores personal data, and needs a schema change | Out of reach for a prep kit |
| Docs with no guard test | Less work | The script drifts from the tutorial | The test is cheap |

## Consequences

**Positive:**
- The human can run a round from the repo alone.

**Negative:**
- A tutorial step change also needs a script edit.
