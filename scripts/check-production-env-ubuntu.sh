#!/usr/bin/env bash
# Ubuntu / production — ortam değişkeni var mı? (değerleri yazdırmaz)
# Kullanım: bash scripts/check-production-env-ubuntu.sh
set -euo pipefail

APP_NAME="${PM2_APP_NAME:-lezzettetek}"
PROJECT_DIR="${PROJECT_DIR:-/var/www/lezzettetek}"

check_key_present() {
  local key="$1"
  local source="$2"
  if [[ "$source" == pm2 ]]; then
    if pm2 env "$APP_NAME" 2>/dev/null | grep -q "^${key}="; then
      echo "OK   $key (pm2)"
    else
      echo "MISS $key (pm2)"
    fi
  else
    if grep -q "^${key}=" "$source" 2>/dev/null; then
      echo "OK   $key ($(basename "$source"))"
    else
      echo "MISS $key ($(basename "$source"))"
    fi
  fi
}

echo "=== PM2 app: $APP_NAME ==="
pm2 describe "$APP_NAME" >/dev/null 2>&1 || { echo "WARN: pm2 app bulunamadı: $APP_NAME"; }

echo ""
echo "=== Next.js env dosyaları: $PROJECT_DIR ==="
ENV_FILES=()
[[ -f "$PROJECT_DIR/.env" ]] && ENV_FILES+=("$PROJECT_DIR/.env")
[[ -f "$PROJECT_DIR/.env.production" ]] && ENV_FILES+=("$PROJECT_DIR/.env.production")
[[ -f "$PROJECT_DIR/.env.production.local" ]] && ENV_FILES+=("$PROJECT_DIR/.env.production.local")
[[ -f "$PROJECT_DIR/.env.local" ]] && ENV_FILES+=("$PROJECT_DIR/.env.local")

if [[ ${#ENV_FILES[@]} -eq 0 ]]; then
  echo "WARN: hiç .env dosyası yok"
else
  for f in "${ENV_FILES[@]}"; do echo "  found: $f"; done
fi

KEYS=(
  NODE_ENV
  NEXT_PUBLIC_SUPABASE_URL
  NEXT_PUBLIC_SUPABASE_ANON_KEY
  SUPABASE_SERVICE_ROLE_KEY
  NEXT_PUBLIC_SITE_URL
  NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW
  NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW
  NEXT_PUBLIC_META_PIXEL_ID
  NEXT_PUBLIC_META_MEASUREMENT_ALLOWED_HOSTS
  META_MEASUREMENT_MODE
  META_PIXEL_ID
  META_CAPI_ACCESS_TOKEN
  META_CAPI_ENABLED
  NEXT_PUBLIC_GA_MEASUREMENT_ID
  IYZI_API_KEY
  IYZI_SECRET_KEY
  IYZI_BASE_URL
  SMTP_HOST
  SMTP_PORT
  SMTP_USER
  SMTP_PASS
  MAIL_FROM
  SMTP_SECURE
  ORDER_NOTIFY_EMAIL
  ADMIN_EMAIL
  HAVALE_BANK_NAME
  HAVALE_ACCOUNT_HOLDER
  HAVALE_IBAN
  HAVALE_PAYMENT_NOTE
  YURTICI_ENV
  YURTICI_USER_GO
  YURTICI_PASS_GO
  YURTICI_USER_TAHSILATLI
  YURTICI_PASS_TAHSILATLI
  YURTICI_INV_CUST_ID
  CUSTOM_BOX_CRON_SECRET
  RESEND_API_KEY
  RESEND_FROM_EMAIL
  CONTACT_NOTIFY_EMAIL
)

echo ""
echo "=== Anahtar kontrolü (OK/MISS) ==="
for key in "${KEYS[@]}"; do
  found_pm2=false
  if pm2 env "$APP_NAME" 2>/dev/null | grep -q "^${key}="; then
    found_pm2=true
    echo "OK   $key (pm2)"
    continue
  fi
  found_file=false
  for f in "${ENV_FILES[@]}"; do
    if grep -q "^${key}=" "$f" 2>/dev/null; then
      found_file=true
      echo "OK   $key ($(basename "$f"))"
      break
    fi
  done
  if ! $found_pm2 && ! $found_file; then
    echo "MISS $key"
  fi
done

echo ""
echo "=== Preview bayrakları (production'da boş/ tanımsız olmalı) ==="
for key in NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW; do
  val_pm2=$(pm2 env "$APP_NAME" 2>/dev/null | grep "^${key}=" | cut -d= -f2- || true)
  val_file=""
  for f in "${ENV_FILES[@]}"; do
  v=$(grep "^${key}=" "$f" 2>/dev/null | head -1 | cut -d= -f2- || true)
  [[ -n "$v" ]] && val_file="$v"
  done
  if [[ "$val_pm2" == "1" || "$val_file" == "1" ]]; then
    echo "WARN $key=1 (kapatın)"
  else
    echo "OK   $key kapalı veya tanımsız"
  fi
done

echo ""
echo "Bitti (secret değerler loglanmadı)."