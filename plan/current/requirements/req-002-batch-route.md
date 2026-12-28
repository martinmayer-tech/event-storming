# REQ-002: The batch route writes the whole batch in one change

## Acceptance criteria

- AC-1: `POST /sticky-batches` takes the new body and answers with the batch id, and each sticky, lane, frame, and connector with its key.
- AC-2: the rate limit counts every object of the batch. A bad key or an unknown lane gets 400 `invalid-batch` and writes nothing.
- AC-3: `PATCH` on a sticky takes `pivotalLabel` as a string or null.
