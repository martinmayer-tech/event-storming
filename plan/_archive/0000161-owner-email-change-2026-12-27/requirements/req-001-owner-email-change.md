# REQ-001: Owner email change

The human wanted an Owner to change another Owner's name and email. The Owner whose address changes must be able to block it.

## Acceptance criteria

- AC-1: an Owner renames another Owner at once. A role change on another Owner still answers 403.
- AC-2: a new address for an Owner waits three days, and the server emails the old address with a block link.
- AC-3: the block link stops the change, signed out. A used or unknown link answers 404.
- AC-4: after three days the server applies the change, and the person confirms the new address.
