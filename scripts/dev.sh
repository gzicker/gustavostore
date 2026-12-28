#!/bin/bash
# Runs both stores locally: http://localhost:3000 (US) and http://localhost:3000/pt-BR (BR).
# Credentials are read from ../creds.env into this process only.
cd "$(dirname "$0")/.." || exit 1
set -a; source ../creds.env; set +a
export VTEX_ACCOUNT=gustavostore FS_DISCOVERY_APP_KEY="$VTEX_APP_KEY" FS_DISCOVERY_APP_TOKEN="$VTEX_APP_TOKEN"
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
# CMS=remote reads the published CMS content instead of content/.
if [ "${CMS:-local}" = local ]; then
  node scripts/content-server.cjs & trap "kill $!" EXIT
  export NODE_OPTIONS="--require $PWD/scripts/local-content.cjs"
fi
npx faststore "${1:-dev}"
