-- Ayşe Teyze'nin Pazarı (manav)
-- 1) sales_channel için 'manav' değeri
-- 2) products tablosuna manav kolonları
-- 3) 31 manav ürünü (pasif, fiyat 0, stok 0)
-- Tekrar çalıştırılabilir: var olan slug'lar atlanır, girilmiş fiyatlar ezilmez.

BEGIN;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_sales_channel_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_sales_channel_check
  CHECK (sales_channel IN ('retail', 'campaign_995', 'manav'));

COMMENT ON COLUMN public.products.sales_channel IS
  'retail: vitrin/perakende; campaign_995: 995 TL kampanya paketi; manav: Ayşe Teyze''nin Pazarı (vitrinde listelenmez).';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS market_section text,
  ADD COLUMN IF NOT EXISTS origin_type text,
  ADD COLUMN IF NOT EXISTS unit_label text,
  ADD COLUMN IF NOT EXISTS swatch_color text,
  ADD COLUMN IF NOT EXISTS is_available_today boolean DEFAULT true;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_market_section_check,
  DROP CONSTRAINT IF EXISTS products_origin_type_check,
  DROP CONSTRAINT IF EXISTS products_swatch_color_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_market_section_check
    CHECK (market_section IS NULL OR market_section IN ('meyve', 'sebze', 'kok')),
  ADD CONSTRAINT products_origin_type_check
    CHECK (origin_type IS NULL OR origin_type IN ('bahce', 'secme')),
  ADD CONSTRAINT products_swatch_color_check
    CHECK (swatch_color IS NULL OR swatch_color ~ '^#[0-9A-Fa-f]{6}$');

COMMENT ON COLUMN public.products.market_section IS 'Manav tezgâhı: meyve | sebze | kok';
COMMENT ON COLUMN public.products.origin_type IS
  'bahce: Ayşe Teyze''nin Bahçesi; secme: Ayşe Teyze seçti';
COMMENT ON COLUMN public.products.unit_label IS 'Satış birimi: kg, adet, 500 g file';
COMMENT ON COLUMN public.products.swatch_color IS 'Görsel yoksa sepette çizilen ürünün rengi (hex)';
COMMENT ON COLUMN public.products.is_available_today IS 'Manav ürünü bugün tezgâhta mı?';

INSERT INTO public.products (
  name, slug, description, price, stock, is_active, sales_channel,
  market_section, origin_type, unit_label, swatch_color, is_available_today, sort_order
)
SELECT
  v.name, v.slug, v.description, 0, 0, false, 'manav',
  v.market_section, v.origin_type, v.unit_label, v.swatch_color, true, v.sort_order
FROM (
  VALUES
    -- Meyve / bahçe
    ('Amasya elma',         'amasya-elma',         'Küçük, mis kokulu', 'meyve', 'bahce', 'kg',   '#C0392B', 2001),
    ('Starking elma',       'starking-elma',       'Koyu kırmızı',      'meyve', 'bahce', 'kg',   '#8E1B1B', 2002),
    ('Golden elma',         'golden-elma',         'Tatlı, yumuşak',    'meyve', 'bahce', 'kg',   '#E2B93B', 2003),
    ('Yeşil elma',          'yesil-elma',          'Ekşi, kıtır',       'meyve', 'bahce', 'kg',   '#7DB043', 2004),
    ('Fuji elma',           'fuji-elma',           'Tatlı, çıtır',      'meyve', 'bahce', 'kg',   '#D9614C', 2005),
    ('Deveci armudu',       'deveci-armudu',       'Kışlık, iri',       'meyve', 'bahce', 'kg',   '#C8B14A', 2006),
    ('Armut',               'armut',               NULL,                'meyve', 'bahce', 'kg',   '#B9B54A', 2007),
    ('Yerli ayva',          'yerli-ayva',          'Kokulu',            'meyve', 'bahce', 'kg',   '#E0C04A', 2008),
    ('Nar',                 'nar',                 'Dolu tane',         'meyve', 'bahce', 'kg',   '#A3242A', 2009),
    ('Portakal',            'portakal',            'Sıkmalık',          'meyve', 'bahce', 'kg',   '#E8892B', 2010),
    ('Limon',               'limon',               'Bol sulu',          'meyve', 'bahce', 'kg',   '#EBD43C', 2011),
    ('Greyfurt',            'greyfurt',            NULL,                'meyve', 'bahce', 'kg',   '#E59A6A', 2012),
    -- Meyve / seçme
    ('Muz (ithal)',         'muz-ithal',           NULL,                'meyve', 'secme', 'kg',   '#E8CF3A', 2013),
    ('Muz (yerli)',         'muz-yerli',           NULL,                'meyve', 'secme', 'kg',   '#DDC23A', 2014),
    ('Ananas',              'ananas',              NULL,                'meyve', 'secme', 'adet', '#C9A23A', 2015),
    ('Kivi',                'kivi',                'Yerli',             'meyve', 'secme', 'kg',   '#7A5A30', 2016),
    ('Avokado',             'avokado',             NULL,                'meyve', 'secme', 'adet', '#3E5A2A', 2017),
    -- Sebze / bahçe
    ('Dolma biber',         'dolma-biber',         NULL,                'sebze', 'bahce', 'kg',   '#4E8C3A', 2101),
    ('Sivri biber',         'sivri-biber',         NULL,                'sebze', 'bahce', 'kg',   '#5C9E3F', 2102),
    ('Salatalık',           'salatalik',           NULL,                'sebze', 'bahce', 'kg',   '#3F7A35', 2103),
    ('Kabak',               'kabak',               NULL,                'sebze', 'bahce', 'kg',   '#7FA04E', 2104),
    ('Patlıcan',            'patlican',            NULL,                'sebze', 'bahce', 'kg',   '#4A2A4E', 2105),
    ('Yerli fasulye',       'yerli-fasulye',       NULL,                'sebze', 'bahce', 'kg',   '#5E9A3E', 2106),
    ('Mor lahana',          'mor-lahana',          NULL,                'sebze', 'bahce', 'kg',   '#6B3A6E', 2107),
    -- Kök & kuruyemiş / bahçe
    ('Patates',             'patates',             NULL,                'kok',   'bahce', 'kg',   '#C9A46A', 2201),
    ('Soğan',               'sogan',               NULL,                'kok',   'bahce', 'kg',   '#C88A4A', 2202),
    ('Havuç',               'havuc',               NULL,                'kok',   'bahce', 'kg',   '#E07A2A', 2203),
    -- Kök & kuruyemiş / seçme
    ('Kastamonu sarımsak',  'kastamonu-sarimsak',  NULL,                'kok',   'secme', 'kg',   '#EDE3D0', 2204),
    ('Zencefil',            'zencefil',            NULL,                'kok',   'secme', 'kg',   '#C9A26A', 2205),
    ('Kestane',             'kestane',             NULL,                'kok',   'secme', 'kg',   '#6B3A1E', 2206),
    ('Ceviz',               'ceviz',               NULL,                'kok',   'secme', 'kg',   '#B08A5A', 2207)
) AS v (
  name, slug, description, market_section, origin_type, unit_label, swatch_color, sort_order
)
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE p.slug = v.slug
);

COMMIT;

-- API'nin yeni kolonları hemen görmesi için
NOTIFY pgrst, 'reload schema';
