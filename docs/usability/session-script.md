---
title: "Usability session script"
summary: "The moderator's script for one 60-minute session with a real EventStorming facilitator."
status: "active"
---
# Usability session script

Read the lines in quotes aloud. Do not help unless the participant is stuck for two minutes or asks twice. Note every hint as "complete with help". The [test plan](test-plan.md) holds the setup and the measures.

## Before the session

- [ ] The app runs and the participant's canvas is empty.
- [ ] The moderator signs in to the same canvas in a second browser.
- [ ] The recording, if consented, has started.
- [ ] The findings copy is open outside the repo, with the participant code.

## Introduction

"Thank you for joining. We are testing the app, not you. Please think aloud as you work: say what you look for, what you expect, and what surprises you. You can stop at any time. Do you agree to the recording?"

Ask two warm-up questions:

1. "How do you usually run an EventStorming workshop, in person or remote?"
2. "What tools do you use for remote workshops today?"

## T1: Tutorial

"Open the tutorial and follow it to the end. Think aloud as you go."

For each step, note the time, any hesitation, and any hint you give. Ask the probe only after the step completes. Each row names the tutorial step id.

| Step id | Section | Watch for | Probe |
|---------|---------|-----------|-------|
| `welcome` | Big Picture | Finds the tutorial and reads the text | "What do you expect next?" |
| `big-picture` | Big Picture | Finds the **Phase** select | "How did you find the phase?" |
| `seed-milestones` | Big Picture | Finds **Add milestones** and sees four pivotal events appear | "Do a few milestones help more than a blank board?" |
| `hold-hotspots` | Big Picture | Finds the hotspot hold in the **Workshop** panel, or skips as a non-owner | "Why would a facilitator hold problems back?" |
| `chaotic-exploration` | Big Picture | Picks the domain event kind and adds several events fast | "How does this compare with a paper wall?" |
| `arrange-timeline` | Big Picture | Drags or uses the keyboard to move stickies into time order | "How would you move many at once?" |
| `pivotal-and-lanes` | Big Picture | Marks a pivotal event and adds a swimlane | "When would you use a lane in your own workshops?" |
| `people-and-systems` | Big Picture | Tells actor from external system | none |
| `walk-through` | Big Picture | Ticks an event as validated during the story | none |
| `problems-opportunities` | Big Picture | Adds a hotspot and an opportunity, and finds **Pain points** | "Where would you look for open problems later?" |
| `vote` | Big Picture | Votes, or asks the owner to start and reveal the vote | "Was the result clear once revealed?" |
| `wrap-up-checks` | Big Picture | Reads the **Wrap-up check** counts and asks what is missing | "What would you do with the board next?" |
| `process-modelling` | Process Modelling | Changes the phase | none |
| `commands` | Process Modelling | Adds a command next to an event | none |
| `policies` | Process Modelling | Adds a policy | "Is the word policy clear here?" |
| `read-models` | Process Modelling | Adds a read model | none |
| `software-design` | Software Design | Changes the phase | none |
| `aggregates` | Software Design | Adds an aggregate | none |
| `technology-notes` | Technology | Opens the edit form and adds a note | "Where would you record the database or service?" |
| `collaboration` | Collaboration | Reads the step | none |
| `share-canvas` | Collaboration | Opens **Share** and invites the moderator code | "Was the role choice clear?" |
| `presence` | Collaboration | Finds the moderator in the people list | none |
| `history` | Collaboration | Opens **History** | "Who made the last change?" |
| `proximity` | Proximity | Moves near the moderator's sticky | none |
| `chat-nearby` | Proximity | Sends a chat message. The moderator replies. | none |
| `voice-nearby` | Proximity | Joins voice. The moderator confirms they hear the participant. | "Would you use voice in a real workshop?" |
| `finish` | Wrap-up | Reaches the end | "What would you tell a colleague about the tutorial?" |

After T1, ask the Single Ease Question: "On a scale from 1, very hard, to 7, no effort at all, how hard was the tutorial?"

## T2 to T6: Further tasks

Ask the Single Ease Question after each task.

1. T2: "Map a process you know well, such as ordering a coffee. Add at least five events in order, one hotspot, and one technology note."
2. T3: "Invite a colleague to this canvas. Use the code I give you." Give a second Keycloak test user code.
3. T4: "Find out who made the most recent edit on the canvas, and what it was." Make one edit as the moderator first.
4. T5: "I am working near your stickies. Ask me a question by text, then by voice." Move your view near theirs first.
5. T6: "Save a copy of this canvas to your computer."

## Debrief

1. Give the System Usability Scale questionnaire.
2. Ask: "What was the hardest part today?"
3. Ask: "What is missing for you to run a real workshop on this canvas?"
4. Ask: "Is there anything else you want to tell us?"
5. Thank the participant. Stop the recording.
6. Within the hour, fill the findings tables with the participant code only.
