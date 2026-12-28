# REQ-001: Workshop state in the shared model

## Acceptance criteria

- AC-1: a workshop root holds the step, the timer end and length, the hotspot hold, the narrator, the vote state, and the votes each. The check refuses any other key or value.
- AC-2: a votes root holds one ballot per subject, as a list of up to 10 sticky ids. A pins root holds each subject's list of up to 100 sticky ids.
- AC-3: a people root holds one display name per subject.
- AC-4: a sticky may hold an author subject, `validated: true`, and `resolved: true`. A patch of false removes a tick.
- AC-5: the tally counts the ballots on live hotspots and opportunities and ranks them. The progress counts validated events and open hotspots.
- AC-6: export writes the ticks and leaves the author out. Import reads the ticks back.
