-- MANUEL ROLLBACK — otomatik migration değil.
-- Eski güvensiz e-posta bazlı uygulama erişimini GERİ GETİRMEZ (yalnızca DB katmanı).
-- service_role yetkileri korunur.

BEGIN;

DROP POLICY IF EXISTS order_custom_box_lines_customer_select_own ON public.order_custom_box_lines;
DROP POLICY IF EXISTS order_custom_boxes_customer_select_own ON public.order_custom_boxes;
DROP POLICY IF EXISTS order_items_customer_select_own ON public.order_items;
DROP POLICY IF EXISTS orders_customer_select_own ON public.orders;

REVOKE SELECT ON TABLE public.order_custom_box_lines FROM authenticated;
REVOKE SELECT ON TABLE public.order_custom_boxes FROM authenticated;
REVOKE SELECT ON TABLE public.order_items FROM authenticated;
REVOKE SELECT ON TABLE public.orders FROM authenticated;

-- orders RLS KAPATILMAZ: rollback eski güvensiz anonim tablo erişimini geri getirmemeli.
-- order_items / order_custom_* RLS açık kalır (politikasız = authenticated erişemez).
-- user_id sütunu isteğe bağlı (veri korunur):
-- ALTER TABLE public.orders DROP COLUMN IF EXISTS user_id;
-- DROP INDEX IF EXISTS idx_orders_user_id;

COMMIT;