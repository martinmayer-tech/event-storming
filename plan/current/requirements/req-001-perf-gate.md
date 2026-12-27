# REQ-001: The Performance gate measures the main thread

The gate timed `pixi.render()` alone. It missed handlers, Yjs observers, React renders, style, and layout.

## Acceptance criteria

- AC-1: each scenario records input latency from each input event to the next frame, and long tasks. Input latency is the 95th percentile, and blocking time sums each long task past 50 ms.
- AC-2: a `remote-pan` phase pans while a second client edits 20 stickies a second. A `panel-remote` phase opens the **Stickies** panel and pans under the same edits. The open time is a measure of its own.
- AC-3: the three measures compare with the base on the same runner. Each fails only past 10% and past its floor. The frame-time measure keeps its three phases.
- AC-4: the remote editor alternates a sticky in view and one off screen, and changes the text and x of each.
- AC-5: the scenario opens the board with the **Stickies** panel shut.
