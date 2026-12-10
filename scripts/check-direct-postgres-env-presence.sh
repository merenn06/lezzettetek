#!/usr/bin/env bash
# Doğrudan PostgreSQL bağlantısı için kullanılan ortam değişkenlerinin
# YALNIZCA varlığını raporlar (değerleri yazdırmaz).
set -euo pipefail

VARS=(
  DATABASE_URL
  SUPABASE_DB_URL
  DIRECT_URL
  PGHOST
  PGUSER
  PGPASSWORD
  PGDATABASE
  POSTGRES_URL
  POSTGRES_PASSWORD
)

echo "=== Direct Postgres env presence (values hidden) ==="
for v in "${VARS[@]}"; do
  if [[ -n "${!v:-}" ]]; then
    echo "SET: ${v} (length=${#v})"
  else
    echo "unset: ${v}"
  fi
done

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
echo ""
echo "=== Repo: pg / DATABASE_URL referansları (paths only) ==="
if command -v rg >/dev/null 2>&1; then
  rg -l 'DATABASE_URL|from ["'\'']pg["'\'']|new Pool' \
    --glob '!node_modules' \
    "${ROOT}" 2>/dev/null || true
else
  grep -Rrl 'DATABASE_URL' "${ROOT}/src" "${ROOT}/scripts" 2>/dev/null || true
fi