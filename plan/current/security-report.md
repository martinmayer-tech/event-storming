# Security Report - 0000194-export-images

## Findings

None open.

## Checks

- The image route reads the board only. It needs a token with access to the canvas, as `GET /export` does, and a stranger gets 403.
- The server parses the query before any render. It refuses unknown keys, repeated keys, bad numbers, and more than 500 ids with 400 `invalid-query`.
- A PNG stays within 4,096 pixels on its longest side, and each caller gets 10 images a minute. A render can't exhaust memory or CPU through the query.
- The SVG writer escapes every text and attribute, and drops characters that XML forbids. Sticky text can't inject markup into the SVG.
- The SVG loads no outside resource. The app draws each strip through a data URL, which the page policy already allows.
- Image replies carry `Cache-Control: no-store`, so no shared cache keeps a private board.
- The MCP tool description marks the text in the picture as untrusted data.
- `@resvg/resvg-wasm` 2.6.2 is MPL-2.0, and `@expo-google-fonts/inter` 0.4.3 is MIT with OFL-1.1 fonts. `pnpm audit` found no high or critical advisory. Its low `hono` advisory and moderate `minimatch` advisory both show on main too.

## Residual risk

- A board of 20,000 stickies takes the server some seconds to draw. The rate limit bounds the load per caller.

## Overall risk

Low. No critical, high, or medium finding.
