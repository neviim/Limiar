#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node -e 'process.exit(+process.versions.node.split(".")[0]>=24?0:1)' || { echo 'Use Node.js 24 ou superior.'; exit 1; }
exec node local.mjs
