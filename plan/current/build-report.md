# Build report - 0000230-touch-pan

**Run speed:** fast

## Agent assessment

- Scope: one light run in canvas-web. Two-finger pan and pinch zoom on the board canvas.
- Scope changes: none.
- Known limits: panels and the minimap take no gestures. A fling has no inertia. WebKit and Firefox run no browser spec for touch, because CDP touch input exists in Chromium only.
- Self-corrections: 8. The prose check refused four commits, the docs check refused two, and the ADR-0186 edit needed a Revision section. The browser spec needed the Stickies panel closed on a phone.
- Stops: none.
- Inherited failures: none. The baseline and the clean-clone suite both passed.
- Improvement: run the throwaway browser stack with the build's environment, so the page's connect policy allows its sync server.
