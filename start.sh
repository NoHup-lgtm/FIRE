#!/bin/sh
set -e

echo "=== MeuFin Starting ==="
echo "NODE_ENV: $NODE_ENV"
echo "PORT: $PORT"
echo "DATABASE_URL set: $([ -n "$DATABASE_URL" ] && echo 'yes' || echo 'NO - MISSING')"
echo "AUTH_SECRET set: $([ -n "$AUTH_SECRET" ] && echo 'yes' || echo 'NO - MISSING')"
echo ""

echo "=== Running Prisma Migrations ==="
node_modules/.bin/prisma migrate deploy
echo "=== Migrations done ==="
echo ""

echo "=== Starting Next.js server ==="
exec node server.js
