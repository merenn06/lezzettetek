import { isManavEnabled } from '@/lib/manav/is-manav-enabled';
import type { MarketOriginType, MarketSection, Product } from '@/types/product';

export const MARKET_SALES_CHANNEL = 'manav' as const;
export const MARKET_PATH = '/ayse-teyzenin-pazari';

export const MARKET_SECTIONS: ReadonlyArray<{ id: MarketSection; label: string }> = [
  { id: 'meyve', label: 'Meyve' },
  { id: 'sebze', label: 'Sebze' },
  { id: 'kok', label: 'Kök & kuruyemiş' },
];

export const MARKET_ORIGINS: ReadonlyArray<{ id: MarketOriginType; label: string }> = [
  { id: 'bahce', label: "Ayşe Teyze'nin Bahçesi" },
  { id: 'secme', label: 'Ayşe Teyze seçti' },
];

export const DEFAULT_SWATCH_COLOR = '#7DB043';

export function isMarketProduct(product: { sales_channel?: string | null }): boolean {
  return product.sales_channel === MARKET_SALES_CHANNEL;
}

export type MarketBlockReason = 'market_closed' | 'inactive' | 'not_today' | 'no_price';

type MarketAvailability = {
  is_active?: boolean | null;
  is_available_today?: boolean | null;
  price?: number | string | null;
};

/** Manav ürünü şu an satılamıyorsa nedeni. Sepet, kart ve sipariş API'si aynı kuralı kullanır. */
export function marketBlockReason(product: MarketAvailability): MarketBlockReason | null {
  if (!isManavEnabled()) return 'market_closed';
  if (product.is_active === false) return 'inactive';
  if (product.is_available_today === false) return 'not_today';
  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0) return 'no_price';
  return null;
}

/** Sepet kaydı description ve image_url alanlarını metin bekler; boş değerler '' olur. */
export function normalizeMarketProduct(row: Product): Product {
  return {
    ...row,
    price: Number(row.price) || 0,
    stock: Number(row.stock) || 0,
    description: row.description?.trim() ?? '',
    image_url: row.image_url?.trim() ?? '',
  };
}
