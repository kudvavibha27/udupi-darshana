#!/usr/bin/env bash
# Makes the package for Node.js hosting: ../udupi-darshana-hostinger.zip
set -euo pipefail
cd "$(dirname "$0")/.."; OUT=$(mktemp -d)
export VITE_SITE_URL="${VITE_SITE_URL:-https://udupi.mahamayahomestays.cloud/}"; VITE_ACCOUNTS_URL="$VITE_SITE_URL" npx vite build
npx rolldown hosting/server.js --format esm --platform node --external express --external mssql --external nodemailer --dir "$OUT"
cp hosting/tables.sql "$OUT/"; cp -r dist "$OUT/public"; rm "$OUT/public/live.json"; cp src/data/live.json "$OUT/start.json"
cat > "$OUT/package.json" <<'J'
{ "name": "udupi-darshana", "version": "1.0.0", "private": true, "type": "module", "main": "server.js", "scripts": { "start": "node server.js" }, "dependencies": { "express": "^5.1.0", "mssql": "^12.8.9", "nodemailer": "^11.1.0" }, "engines": { "node": ">=20" } }
J
(cd "$OUT" && npm install --package-lock-only --omit=dev --silent && rm -f "$OLDPWD/../udupi-darshana-hostinger.zip" && zip -qr "$OLDPWD/../udupi-darshana-hostinger.zip" .)
