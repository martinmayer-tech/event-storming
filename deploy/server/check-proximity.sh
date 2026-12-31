#!/bin/sh
# Checks that the live proximity service speaks a contract that the app's vendored SDK can use (ADR-0220).
#   deploy/server/check-proximity.sh [git ref]
# The ref names the version of the app to check, such as origin/main before an update. It defaults to HEAD.
# The service fits when its contract has the same major version as the SDK's, and the same or a higher minor.
# The sync server asks GET /api/v1/me with its own backend token, from inside its container, so no secret
# leaves the container. The script changes nothing, and it never moves the service to another commit.
set -eu
cd "$(dirname "$0")/../.."

fail() { echo "$1" >&2; exit 2; }
[ $# -le 1 ] || fail "Usage: deploy/server/check-proximity.sh [git ref]"
ref=${1:-HEAD}

sdk=$(git ls-tree --name-only "$ref" vendor/ | grep '/proximity-client-.*\.tgz$' | head -n 1)
[ -n "$sdk" ] || fail "$ref holds no SDK in vendor/."
need=$(git show "$ref:$sdk" | tar -xzO package/package.json | sed -n 's/^ *"proximityContract": *"\([0-9]*\.[0-9]*\.[0-9]*\)".*/\1/p')
[ -n "$need" ] || fail "$sdk names no proximityContract."

# The sync server holds the settings only while voice and chat are on.
have=$("$(dirname "$0")/compose.sh" exec -T sync-server node -e '
  const { PROXIMITY_URL: url, PROXIMITY_TOKEN_URL: tokenUrl, PROXIMITY_CLIENT_ID: id, PROXIMITY_CLIENT_SECRET: secret } = process.env;
  if (!url || !tokenUrl || !id || !secret) { console.log("off"); process.exit(0); }
  const body = new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret });
  fetch(tokenUrl, { method: "POST", body })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`token ${r.status}`))))
    .then(({ access_token: token }) => fetch(`${url}/api/v1/me`, { headers: { Authorization: `Bearer ${token}` } }))
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`me ${r.status}`))))
    .then((me) => console.log(typeof me.contract === "string" ? me.contract : "none"))
    .catch((error) => { console.log(`error ${error.message}`); });
' | tail -n 1)

case "$have" in
  off) fail "Voice and chat are off, so there is no service to check." ;;
  "error "*) fail "The sync server could not ask the proximity service: ${have#error }." ;;
  none) fail "The proximity service names no contract, so it predates 0.89.0. The SDK of $ref needs contract $need. Update the service first." ;;
esac

major() { echo "$1" | cut -d . -f 1; }
minor() { echo "$1" | cut -d . -f 2; }
if [ "$(major "$have")" != "$(major "$need")" ]; then
  fail "The proximity service speaks contract $have, and the SDK of $ref needs $need. Their major versions differ, so voice and chat would stop."
fi
if [ "$(minor "$have")" -lt "$(minor "$need")" ]; then
  fail "The proximity service speaks contract $have, and the SDK of $ref needs $need or newer. Update the service first."
fi
echo "The proximity service speaks contract $have, which fits the SDK of $ref (contract $need)."
