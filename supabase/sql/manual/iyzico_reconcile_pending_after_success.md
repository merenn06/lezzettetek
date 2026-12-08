# iyzico SUCCESS — sipariş hâlâ pending_payment (acil kurtarma)

## Belirtiler

- iyzico panelinde ödeme **SUCCESS**
- Log: `SUCCESS but order <uuid> not in payable state`
- `orders.status = pending_payment`, `payment_status` çoğunlukla **NULL**

## Kök neden (kod düzeltmesi öncesi)

Callback güncellemesi `.neq('payment_status', 'paid')` kullanıyordu; SQL'de `NULL != 'paid'` satırı seçmez.  
Yeni iyzico siparişleri `payment_status: null` ile oluşturulur → **UPDATE 0 satır**.

## Ön koşul — ödeme doğrulama (tekrar tahsilat yok)

1. iyzico panelinde **Payment ID** ve tutarı doğrula (ör. `4347839396`, `2795`).
2. Sipariş `payment_method = iyzico`, `id` query param ile callback'teki `orderId` ile aynı.
3. `conversationId` boş olabilir; eşleştirme **callback URL `orderId`** + iyzico retrieve ile yapılır.

## Seçenek A — Deploy sonrası (tercih)

Tek komut (iyzico `/payment/detail` doğrulama + reconcile + idempotent fulfillment):

```bash
cd /var/www/lezzettetek-v2-orders-secure   # prod app dizini
npx tsx scripts/iyzico-reconcile-stuck-order.ts \
  --order-id d1b28074-ca71-4fd9-9ab5-c114219b2475 \
  --payment-id 4347839396 \
  --amount 2795
```

Kaynak: `recoverStuckIyzicoPaidOrder()` — tekrar tahsilat yok; kısmi hatada yeniden çalıştırılabilir.

## Seçenek B — Tek seferlik SQL (deploy öncesi acil)

**Yalnızca** iyzico SUCCESS doğrulandıktan sonra, service role / SQL Editor:

```sql
-- Önce salt okunur kontrol
SELECT id, status, payment_status, payment_method, total_price, iyzico_payment_id
FROM public.orders
WHERE id = 'd1b28074-ca71-4fd9-9ab5-c114219b2475';

BEGIN;

UPDATE public.orders
SET
  status = 'paid',
  payment_status = 'paid',
  payment_provider = 'iyzico',
  iyzico_payment_id = '4347839396',
  total_price = 2795,
  paid_at = COALESCE(paid_at, now())
WHERE id = 'd1b28074-ca71-4fd9-9ab5-c114219b2475'
  AND payment_method = 'iyzico'
  AND status IN ('pending_payment', 'payment_failed')
  AND (payment_status IS NULL OR payment_status IS DISTINCT FROM 'paid');

-- 1 satır etkilenmeli
COMMIT;
```

## Deploy sonrası manuel adımlar (bu sipariş için)

1. Admin panelden kargo oluştur (veya otomatik job tekrar tetiklenirse bekle).
2. Onay e-postası gitmediyse: `dispatchEmailsAfterIyzicoPaid(orderId)` (uygulama log/script).
3. Meta Purchase: CAPI claim tablosu — çift gönderimden kaçın; gerekirse tek sefer admin/meta kontrolü.

## Regresyon

`src/lib/payment/iyzico-payable-order.ts` — `payment_status.is.null` OR `neq.paid` filtresi.