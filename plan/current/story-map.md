---
title: "Story Map - 0000025-proximity-voice"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000025-proximity-voice

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Talk to people nearby | Link to people in voice within 1,000 canvas units of my view centre | US-001 | REQ-001 |
| Talk to people nearby | Keep a link until the peer moves past 1,200 units | US-001 | REQ-001 |
| Talk to people nearby | Link to the nearest 6 when more people are near | US-001 | REQ-001 |
| Talk to people nearby | Hear a far person more quietly | none | gap: out of scope |
| Reach peers | Join and leave the voice roster on my canvas connection | US-002 | REQ-002 |
| Reach peers | Send my view centre as I pan | US-002 | REQ-002 |
| Reach peers | Exchange offers, answers, and candidates with one peer through the server | US-002 | REQ-002 |
| Reach peers | Get `voice-full` when 50 people are in voice | US-002 | REQ-002 |
| Reach peers | Join voice as an agent | none | gap: out of scope |
| Cross a strict network | Fetch ICE servers with a 1-hour TURN credential | US-003 | REQ-003 |
| Cross a strict network | Run coturn with Docker Compose | US-003 | REQ-003 |
| Use the voice panel | Open the panel from the **Voice** button | US-004 | REQ-004 |
| Use the voice panel | Read that voice links browsers directly and nobody records it | US-004 | REQ-004 |
| Use the voice panel | Join voice and grant the microphone | US-004 | REQ-004 |
| Use the voice panel | See who I talk with | US-004 | REQ-004 |
| Use the voice panel | Mute, unmute, and leave by keyboard | US-004 | REQ-004 |
| Use the voice panel | Read "Microphone blocked" when the browser refuses | US-004 | REQ-004 |
| Use the voice panel | Share video or a screen | none | gap: out of scope |
| Check the whole path | Watch two near browsers link while a far browser stays apart | US-004 | REQ-004 |

## Gaps

- Volume by distance: the brief puts it out of scope. A link is on or off.
- Voice for agents: the brief puts it out of scope. Agents hold no audio device, and text chat serves them.
- Video and screen sharing: the brief puts them out of scope.
