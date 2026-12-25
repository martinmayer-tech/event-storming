# Doc manifests

Each file under `docs/` has one manifest in this folder. The manifest fixes the scope and rules of the doc.
Read the manifest before you edit a doc. `manifest.schema.json` describes each field.
A manifest with `mode: starter` reports breaches as warnings. Rewrite the doc, then remove that key.

## Docs

- `docs/adr/`: architecture decision records. Manifest: `adr.yml`.
- `docs/agent-api.md`: how agents get a token and call the agent API. Manifest: `agent-api.md.yml`.
- `docs/agent-mcp.md`: how agents install, configure, and call the MCP server. Manifest: `agent-mcp.md.yml`.
- `docs/api-index.md`: endpoints that components expose. Manifest: `api-index.md.yml`.
- `docs/architecture-overview.md`: how the system fits together. Manifest: `architecture-overview.md.yml`.
- `docs/component-registry.md`: components and their purpose docs. Manifest: `component-registry.md.yml`.
- `docs/decisions-index.md`: list of decision records. Manifest: `decisions-index.md.yml`.
- `docs/dependency-graph.md`: dependencies between components. Manifest: `dependency-graph.md.yml`.
- `docs/about.md`: the product version record. Manifest: `about.md.yml`.
- `docs/usability/test-plan.md`: how to run a round of facilitator usability sessions. Manifest: `usability/test-plan.md.yml`.
- `docs/usability/session-script.md`: the moderator's script for one session. Manifest: `usability/session-script.md.yml`.
- `docs/usability/findings-template.md`: the table layout for a round's findings. Manifest: `usability/findings-template.md.yml`.
- `docs/design/claude-design-brief.md`: the brief for a Claude Design prototype of the canvas UI. Manifest: `design/claude-design-brief.md.yml`.
