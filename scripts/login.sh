#!/usr/bin/env bash
# Makes hosting/login.zip, which the free Azure web app downloads and runs. It holds no passwords.
set -euo pipefail
cd "$(dirname "$0")/.."; OUT=$(mktemp -d)
npx rolldown hosting/login.js --format esm --platform node --external express --external mssql --external nodemailer --dir "$OUT"
cp hosting/tables.sql "$OUT/"; mv "$OUT/login.js" "$OUT/server.js"
cat > "$OUT/package.json" <<'J'
{ "name": "udupi-darshana-login", "version": "1.0.0", "private": true, "type": "module", "main": "server.js", "scripts": { "start": "node server.js" }, "dependencies": { "express": "^5.1.0", "mssql": "^12.8.9", "nodemailer": "^11.1.0" }, "engines": { "node": ">=20" } }
J
(cd "$OUT" && npm install --omit=dev --silent --no-audit --no-fund && rm -f "$OLDPWD/hosting/login.zip" && zip -qry "$OLDPWD/hosting/login.zip" . -x '*.map' '*.d.ts')
