# Build report - 0000126-firefox-canvas-tab-trap

## Agent assessment

- **Parallelism:** the baseline ran beside the keyboard spec runs.
- **Self-corrections:** 1.
  - The first `tabTo` kept explicit Shift+Tab keys, and one search still relied on a wrap. Avoidable: derive the key in every call.
- **Improvement suggestions:**
  - P3: probe an engine fault in the app before naming it an app bug.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.
