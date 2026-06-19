#!/usr/bin/env bash
# =====================================================================
# Spack — teste local DENTRO do Cowork (sem Supabase, sem root)
# ---------------------------------------------------------------------
# O ambiente Cowork NÃO traz PostgreSQL pré-instalado nem as extensões
# contrib (pgcrypto/citext). Este script contorna isso:
#   - sobe um Postgres em modo usuário via `pgserver` (pip, sem root);
#   - gera um schema adaptado SÓ p/ teste: remove CREATE EXTENSION,
#     troca CITEXT->TEXT e injeta um shim de gen_random_bytes().
# Em produção (Supabase) use db/schema.sql ORIGINAL — lá pgcrypto/citext
# existem e nada disso é necessário.
#
# Uso:  bash cowork-local-test.sh
# =====================================================================
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
SOCK=/tmp/spack_sock; DATA=/tmp/spack_data
PORT=5433

echo "### 0. garantindo pgserver (Postgres em modo usuário)"
python3 -c "import pgserver" 2>/dev/null || pip install pgserver --break-system-packages -q
PGBIN="$(python3 -c "import os,pgserver;print(os.path.dirname(pgserver.__file__))")/pginstall/bin"
export PATH="$PGBIN:$PATH"

echo "### 1. (re)inicializando cluster"
rm -rf "$DATA" "$SOCK"; mkdir -p "$SOCK"
initdb -D "$DATA" -U spack --auth=trust >/tmp/spack_initdb.log 2>&1
pg_ctl -D "$DATA" -l /tmp/spack_pg.log -o "-p $PORT -k $SOCK -c listen_addresses=''" start >/dev/null
sleep 2
psql -h "$SOCK" -p $PORT -U spack -d postgres -qc "CREATE DATABASE spack;"

echo "### 2. carregando schema adaptado"
SHIM=$(cat <<'SQL'
CREATE OR REPLACE FUNCTION gen_random_bytes(n integer) RETURNS bytea AS $$
  SELECT decode(string_agg(lpad(to_hex((random()*255)::int),2,'0'),''),'hex')
  FROM generate_series(1,n);
$$ LANGUAGE sql VOLATILE;
SQL
)
{ echo "$SHIM"; sed -e '/CREATE EXTENSION IF NOT EXISTS pgcrypto/d' \
      -e '/CREATE EXTENSION IF NOT EXISTS citext/d' \
      -e 's/\bCITEXT\b/TEXT/g' "$ROOT/db/schema.sql"; } \
  | psql -h "$SOCK" -p $PORT -U spack -d spack -q -v ON_ERROR_STOP=1 -f -
echo "    schema OK -> $(psql -h "$SOCK" -p $PORT -U spack -d spack -tAc "select count(*) from information_schema.tables where table_schema='public'") objetos"

echo "### 3. backend: deps + env"
cd "$ROOT/backend"
[ -d node_modules ] || npm install --no-audit --no-fund >/dev/null 2>&1
export DATABASE_URL="postgres://spack@/spack?host=$SOCK&port=$PORT"
export PGSSL=false JWT_SECRET=chave-de-teste NODE_ENV=development

echo "### 4. seed Copa 2026"
node seed/seed.mjs

echo "### 5. testes"
NODE_ENV=test node test_e2e.mjs | tail -3
node test_scoring.mjs | tail -2

echo "### 6. encerrando Postgres"
pg_ctl -D "$DATA" stop >/dev/null 2>&1 || true
echo "### PRONTO"
