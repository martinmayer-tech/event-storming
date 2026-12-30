# Security Report - 0000207-proximity-voice-and-chat

## Findings

None open.

## Checks

- The ticket route runs the canvas access check and refuses agent tokens.
- A person who loses access leaves the space, and a failed removal tries again.
- The SDK is MIT, built from a pinned commit of the proximity repository.
- The backend secret comes from the server settings, and no test prints it.

## Residual risk

- The proximity service holds chat in memory, so every member of a canvas may read it.

## Overall risk

Low. No critical, high, or medium finding.
