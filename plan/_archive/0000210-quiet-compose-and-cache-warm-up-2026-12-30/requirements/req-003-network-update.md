# REQ-003: an update never leaves a container on the old network

## Acceptance criteria

- AC-1: `compose.sh up` stops with exit 4 when the stack's network has another subnet, or when a running container sits on another network. Its message names `compose.sh down`, and it runs no Compose command.
- AC-2: a new server, a stack on the right network, and every command other than `up` go ahead.
- AC-3: "Update the app" in `deploy/server/README.md` warns about the first update to 0.57.0 or later, and gives the down with no `-v`.
- AC-4: the rehearsal starts the databases on an older network first, and `compose.sh` refuses the update until a down.
