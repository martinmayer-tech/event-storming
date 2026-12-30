# REQ-001: the server realm gives the backend its proximity client

## Acceptance criteria

- AC-1: the server realm holds `event-storming-backend`, a confidential client with a service account only. Its one mapper adds the audience `proximity-chat`, and its secret is `${PROXIMITY_CLIENT_SECRET}`.
- AC-2: `proximity-setup.sh` adds both realm parts to a running realm, and runs again safely. It writes a missing secret into the settings and keeps every other line.
- AC-3: `setup.sh` writes `PROXIMITY_CLIENT_SECRET`. Voice and chat stay off until `PROXIMITY_PUBLIC_URL` holds a value too.
