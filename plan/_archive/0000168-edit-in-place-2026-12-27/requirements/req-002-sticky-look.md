# REQ-002: Stickies show their edge and shadow

## Acceptance criteria

- AC-1: each sticky keeps its 1 px edge at 35% alpha. The selected sticky shows a 3 px `#2F5BD3` edge in its own shape.
- AC-2: each sticky casts a shadow 5 px right and 6 px down, with an 8 px blur at 40% alpha.
- AC-3: the dragged sticky casts a deeper shadow, 10 px right and 12 px down, with a 12 px blur at 48% alpha.
- AC-4: the shadows reuse one texture per kind and state, and the scene still draws only after a change.
- AC-5: the aggregate keeps its teal octagon.

## Out of scope

A dark theme.
