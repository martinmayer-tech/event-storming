---
title: "Usability test plan"
summary: "How the human runs one round of usability sessions with real EventStorming facilitators."
status: "active"
---
# Usability test plan

This plan prepares one round of moderated sessions with real EventStorming facilitators (ADR-0140). Run each session with the [session script](session-script.md). Record results in the [findings template](findings-template.md).

## Goals

- Learn whether a facilitator can run a Big Picture session on the canvas with no help.
- Learn whether the tutorial teaches the method and the collaboration features.
- Find the faults that stop or slow a facilitator, ranked by severity.

## Participants

- Five facilitators per round. Five sessions find most usability faults. Run a second round after fixes.
- Each has run at least one EventStorming workshop, in person or remote.
- Mix experience: at least two with fewer than five workshops, and at least one with more than twenty.
- Mix browsers: Chromium, Firefox, and Safari each at least once.
- Exclude people who built or reviewed this app.

## Setup

1. Run the app on a server, as [the guide to one server](../../deploy/server/README.md) describes. `docker compose up` alone serves your own machine only.
2. Add a user for the participant and one for the moderator with `deploy/server/add-user.sh`. Use the codes `p1` to `p5`, never names.
3. Create a fresh canvas for each session. The moderator shares it with the participant as an editor.
4. Join a video call with screen sharing. The moderator joins the canvas in a second browser, so presence, chat, and voice have a second person.
5. Check that the participant's browser allows the microphone, for the voice step.
6. Allow 60 minutes: 5 for the introduction, 40 for tasks, 10 for the debrief, and 5 spare.

## Tasks

| Task | Covers | Success |
|------|--------|---------|
| T1: Complete the tutorial | Every tutorial step | The participant reaches the **Session complete** step |
| T2: Map a short process | Stickies, phases, hotspots, technology notes | Five or more events in order, one hotspot, and one technology note |
| T3: Invite a colleague | Sharing | The moderator appears in the share list |
| T4: Find a past change | History | The participant names who made a change |
| T5: Talk to the nearby person | Proximity chat and voice | A message and a voice join reach the moderator |
| T6: Save the canvas | JSON export | A JSON file downloads |

The session script gives the exact prompts.

## Measures

- Task success: complete, complete with help, or failed, per task.
- Time on task, from the prompt to success or give-up.
- Errors: each wrong path the participant takes.
- Single Ease Question after each task, from 1 (very hard) to 7 (no effort at all).
- System Usability Scale at the end. A score below 68 is below average.
- Severity of each finding: 1 cosmetic, 2 minor, 3 major, 4 blocks the task.

## Ethics and data

- Get informed consent before the session starts. Say what you record and why, and that the participant can stop at any time.
- Record only with consent. Keep recordings and contact details outside this repository and delete them after the round.
- Write notes with participant codes `P1` to `P5`. Never write a name, email, or employer in the repo.
- Delete the session canvases and the Keycloak test users after the round.
- File each fault of severity 2 or more as a backlog entry with `node ravintio-north-star/scripts/reserve-id.mjs`. Quote no participant words that could identify them.
