#!/bin/sh
# Lists, approves, or declines the requests that Owners send to support about other Owners (0000160).
#   deploy/server/support.sh list
#   deploy/server/support.sh approve <request id> ["note to the person who asked"]
#   deploy/server/support.sh decline <request id> ["note to the person who asked"]
# Approval carries out the change at once. Both decisions email the person who asked.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../.."
[ $# -ge 1 ] || { echo "Usage: deploy/server/support.sh list | approve <id> [note] | decline <id> [note]" >&2; exit 2; }
exec "$here/compose.sh" exec -T sync-server node --import tsx src/supportCli.ts "$@"
