# REQ-001: an update from an older settings file runs with no warning

## Acceptance criteria

- AC-1: with a settings file from before 0000209, `compose.sh config` prints no warning about a missing setting, and voice and chat stay off.
- AC-2: `compose.sh` gives an empty value only to an optional setting that the file and the shell both lack. A value in either one wins.
- AC-3: every bare `${NAME}` in the server's Compose files names a setting that the files require or that `compose.sh` fills.
- AC-4: "Update the app" in `deploy/server/README.md` says that buildx is optional, and names the package that silences its warning.
