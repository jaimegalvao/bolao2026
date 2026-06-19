#!/usr/bin/env bash
# =====================================================================
# Spack — deploy do schema + seed da Copa 2026 no Supabase (ou qualquer
# Postgres real). Usa o db/schema.sql ORIGINAL (com pgcrypto/citext),
# que no Supabase funciona sem adaptação.
#
# Uso:
#   export DATABASE_URL="postgres://postgres:SENHA@db.xxxx.supabase.co:5432/postgres"
#   bash deploy-supabase.sh
#
# Pré-requisitos: psql e node instalados, e rede liberada até o Supabase.
# (Normalmente roda na SUA máquina, não no sandbox do Cowork.)
# =====================================================================
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ -z "$DATABASE_URL" ]; then
  echo "ERRO: defina DATABASE_URL antes de rodar."
  echo 'Ex.: export DATABASE_URL="postgres://postgres:SENHA@db.xxxx.supabase.co:5432/postgres"'
  exit 1
fi

echo "### 1/3 — aplicando schema (db/schema.sql)"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$ROOT/db/schema.sql"

echo "### 2/3 — configurando backend/.env"
cd "$ROOT/backend"
cat > .env <<ENV
DATABASE_URL=$DATABASE_URL
JWT_SECRET=${JWT_SECRET:-troque-esta-chave-por-uma-bem-longa-e-secreta}
PGSSL=true
NODE_ENV=production
PORT=3000
ENV
[ -d node_modules ] || npm install --no-audit --no-fund

echo "### 3/3 — populando Copa do Mundo 2026 (idempotente)"
node seed/seed.mjs

echo
echo "### PRONTO. Suba o servidor com:  cd backend && npm start"
echo "### Front-end já é servido em /  (backend/public/index.html)"
