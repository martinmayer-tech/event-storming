---
title: "Domain Glossary - Connectors and snapping"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.1.0"
---
# Domain Glossary - Connectors and snapping

**Feature:** 0000237-connector-styles
**Version:** 0.67.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Connector | A line from one sticky or item to another, in the `connectors` root | arrow, line | ADR-0243 |
| Connector style | How a connector runs: straight, elbow, or curved | line type | ADR-0243 |
| Arrowhead | The head at the end, the start, both ends, or neither | arrow | ADR-0243 |
| Route | The points a connector draws through, worked out on each reader | path | ADR-0244 |
| Obstacle | A sticky or item near a connector that an elbow route goes around | none | ADR-0244 |
| Corridor | The box around a connector's two ends, grown by 200 pixels, where obstacles count | none | ADR-0244 |
| Snap | Moving a dragged box onto a nearby edge, centre, or grid line | none | ADR-0245 |
| Guide | The line that shows a snap match during a drag | alignment guide | ADR-0245 |
| Layout action | Align, distribute, or tidy applied to a selection | arrange | ADR-0246 |
