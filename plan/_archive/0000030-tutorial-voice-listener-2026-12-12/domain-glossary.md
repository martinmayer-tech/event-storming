---
title: "Domain Glossary - Voice step with a listener"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.21.0"
---
# Domain Glossary - Voice step with a listener

**Feature:** 0000030-tutorial-voice-listener
**Version:** 0.21.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Heard | The voice state when Mute is off and a nearby browser reports that it receives the learner's audio (ADR-0043) | someone hears you | canvas-web |
| Receiver report | The RTCP report a receiving browser sends about the audio it gets. The sender lists it as a `remote-inbound-rtp` stats record. | RTCP RR | canvas-web |
| Listener | A second person in voice near the learner whose browser receives the learner's audio | hearer | canvas-web |
| Kept heard state | The page's record that a nearby browser heard the learner at least once. Leave voice does not clear it. | heard prop | canvas-web |
| Tutorial activity | What a step check reads beside the snapshots: `people`, `events`, and `heard` (ADR-0040, ADR-0043) | activity | canvas-web |
