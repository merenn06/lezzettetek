import {
  isMarketProduct,
  MARKET_ORIGINS,
  MARKET_SALES_CHANNEL,
  MARKET_SECTIONS,
} from '@/lib/manav/market-product';

type AdminMarketFields =
  | { ok: true; fields: Record<string, unknown> }
  | { ok: false; error: string };

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Admin formundan gelen manav alanlarını doğrular.
 * sales_channel gönderilmediyse hiçbir kolona dokunmaz; kavanoz kayıtları eskisi gibi çalışır.
 */
export function parseAdminMarketFields(body: Record<string, unknown>): AdminMarketFields {
  if (body.sales_channel === undefined) return { ok: true, fields: {} };

  if (body.sales_channel === 'retail') {
    return {
      ok: true,
      fields: {
        sales_channel: 'retail',
        market_section: null,
        origin_type: null,
        unit_label: null,
        swatch_color: null,
      },
    };
  }

  if (!isMarketProduct({ sales_channel: String(body.sales_channel) })) {
    return { ok: false, error: 'Geçersiz satış kanalı.' };
  }
  if (!MARKET_SECTIONS.some((section) => section.id === body.market_section)) {
    return { ok: false, error: 'Manav ürünü için tezgâh bölümü seçin.' };
  }
  if (!MARKET_ORIGINS.some((origin) => origin.id === body.origin_type)) {
    return { ok: false, error: 'Manav ürünü için köken seçin.' };
  }
  const unitLabel = text(body.unit_label);
  if (!unitLabel) return { ok: false, error: 'Manav ürünü için birim girin (örn. kg).' };

  const swatchColor = text(body.swatch_color);
  if (swatchColor && !HEX_COLOR.test(swatchColor)) {
    return { ok: false, error: 'Renk #RRGGBB biçiminde olmalı.' };
  }

  return {
    ok: true,
    fields: {
      sales_channel: MARKET_SALES_CHANNEL,
      market_section: body.market_section,
      origin_type: body.origin_type,
      unit_label: unitLabel,
      swatch_color: swatchColor,
      is_available_today: body.is_available_today !== false,
      is_active: body.is_active !== false,
    },
  };
}
