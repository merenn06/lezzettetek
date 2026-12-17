-- Müşteri ücretsiz kargo eşiği 2.500 TL. Eşik altındaki kargo ücreti değişmez.

UPDATE public.custom_box_cost_settings
SET free_shipping_threshold = 2500,
    updated_at = now()
WHERE free_shipping_threshold = 1990;

ALTER TABLE public.custom_box_cost_settings
  ALTER COLUMN free_shipping_threshold SET DEFAULT 2500;
