# REQ-001: Board objects in the shared model

## Acceptance criteria

- AC-1: a sticky may hold `pivotal: true`. A patch of `pivotal: false` removes the key. The schema check refuses any other value.
- AC-2: `label` is a twelfth sticky kind. No phase palette lists it, and every sticky path accepts it.
- AC-3: lanes, frames, and connectors live in their own roots. Each has add, update or delete, and list calls, with a cap per canvas.
- AC-4: deleting a sticky deletes every connector that touches it, in the same transaction.
- AC-5: the schema check accepts the three new roots. It refuses a bad field, name, or size, and a connector that joins a sticky to itself.
- AC-6: export writes lanes, frames, live connectors, and the pivotal flag. Import reads them back and skips ids the canvas already holds.
