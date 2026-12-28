# REQ-002: The sync server checks and serves board objects

## Acceptance criteria

- AC-1: the update check reads each changed lane, frame, and connector and refuses a bad one. It refuses growth past each cap.
- AC-2: REST routes list, add, update, and delete lanes and frames, and list, add, and delete connectors. Viewers read only.
- AC-3: a connector to a sticky the canvas does not hold gets 400. An unknown id gets 404.
- AC-4: the sticky routes take and return `pivotal`, and accept the `label` kind.
- AC-5: the OpenAPI file and the agent API guide list every new route.
