# REQ-006: the product version shows where people and agents look

## Acceptance criteria

- AC-1: the board menu and the foot of the home page show the product name, the version from `product.yml`, and the short commit.
- AC-2: `GET /api/v1/version` answers `{product, commit}` with no sign-in.
- AC-3: `get_board_summary` returns the server version beside the summary.
- AC-4: "Check the deployment" in `deploy/server/README.md` gives the curl check.
