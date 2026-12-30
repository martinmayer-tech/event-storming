# REQ-004: Board images and agents report the reactions

## Acceptance criteria

- AC-1: board images draw the pills as the scene does, turned on a diamond. A `reactions` include part turns them off.
- AC-2: `GET /stickies` and `GET /stickies/{stickyId}` give each sticky's reaction counts, so `get_sticky` reports them.
- AC-3: the board summary lists the stickies with reactions.
