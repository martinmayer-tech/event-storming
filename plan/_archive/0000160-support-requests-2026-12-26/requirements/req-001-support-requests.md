# REQ-001: Support requests

An Owner can't remove another Owner or change their role (ADR-0174). The human wanted those changes to go through support, with reasons.

## Acceptance criteria

- AC-1: an Owner asks support to remove another Owner, or to change their role, and gives reasons. If the other Owner owns boards, the request names an inheritor.
- AC-2: the sync server emails each request to the support address.
- AC-3: the row shows **Waiting for support** until support decides, and the Owner who asked can withdraw the request.
- AC-4: a server script approves or declines a request, and emails the outcome to the Owner who asked.
