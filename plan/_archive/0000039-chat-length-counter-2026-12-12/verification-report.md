---
title: "Verification Report - 0000039-chat-length-counter"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000039-chat-length-counter

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in, opened a new canvas, and opened **Chat**.
2. The spec filled the **Message** field with three drafts and read the counter and the field state.
3. It pressed **Send** on the over-long draft, read the alert and the field description, and ran axe-core.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser | verified | An empty field read "500 characters left". 496 letters, two emoji, and outer spaces read "2 characters left", with `aria-invalid="false"`. |
| REQ-001 AC-2 | Browser | verified | 510 letters read "10 characters over", with `aria-invalid="true"`. The counter rendered under the field. |
| REQ-001 AC-3 | Browser | verified | **Send** showed "Message is empty or too long". The field description held the note, "10 characters over", and the error. axe-core found no violation. |
