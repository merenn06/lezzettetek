-- Kutu stok atomik düşüm / iade + sipariş bayrakları

SET lock_timeout = '5s';
SET statement_timeout = '120s';

ALTER TABLE public.order_custom_boxes
  ADD COLUMN IF NOT EXISTS stock_committed boolean NOT NULL DEFAULT false;

ALTER TABLE public.order_custom_boxes
  ADD COLUMN IF NOT EXISTS stock_restored boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.custom_box_deduct_stock(
  p_box_product_id uuid,
  p_quantity integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row custom_box_products%ROWTYPE;
  v_updated integer;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RETURN false;
  END IF;

  SELECT * INTO v_row
  FROM public.custom_box_products
  WHERE id = p_box_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_row.uses_source_stock THEN
    IF v_row.source_product_id IS NULL THEN
      RETURN false;
    END IF;
    UPDATE public.products
    SET stock = stock - p_quantity
    WHERE id = v_row.source_product_id
      AND stock >= p_quantity;
    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN v_updated = 1;
  END IF;

  IF v_row.dedicated_stock IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.custom_box_products
  SET dedicated_stock = dedicated_stock - p_quantity,
      updated_at = now()
  WHERE id = p_box_product_id
    AND dedicated_stock >= p_quantity;
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.custom_box_restore_stock(
  p_box_product_id uuid,
  p_quantity integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row custom_box_products%ROWTYPE;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RETURN false;
  END IF;

  SELECT * INTO v_row
  FROM public.custom_box_products
  WHERE id = p_box_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_row.uses_source_stock THEN
    IF v_row.source_product_id IS NULL THEN
      RETURN false;
    END IF;
    UPDATE public.products
    SET stock = stock + p_quantity
    WHERE id = v_row.source_product_id;
    RETURN true;
  END IF;

  IF v_row.dedicated_stock IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.custom_box_products
  SET dedicated_stock = dedicated_stock + p_quantity,
      updated_at = now()
  WHERE id = p_box_product_id;
  RETURN true;
END;
$$;

ALTER FUNCTION public.custom_box_deduct_stock(uuid, integer) SET search_path = public;
ALTER FUNCTION public.custom_box_restore_stock(uuid, integer) SET search_path = public;

REVOKE ALL ON FUNCTION public.custom_box_deduct_stock(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.custom_box_deduct_stock(uuid, integer) FROM anon;
REVOKE ALL ON FUNCTION public.custom_box_deduct_stock(uuid, integer) FROM authenticated;

REVOKE ALL ON FUNCTION public.custom_box_restore_stock(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.custom_box_restore_stock(uuid, integer) FROM anon;
REVOKE ALL ON FUNCTION public.custom_box_restore_stock(uuid, integer) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.custom_box_deduct_stock(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.custom_box_restore_stock(uuid, integer) TO service_role;