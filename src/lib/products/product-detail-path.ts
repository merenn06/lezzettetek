import { campaign995DetailPath } from '@/lib/campaign995/packages';
import { isMarketProduct, MARKET_PATH } from '@/lib/manav/market-product';
import type { Product } from '@/types/product';

type ProductLinkInput = Pick<Product, 'slug' | 'sales_channel'>;

/** Perakende ve 995 kampanya detay route'ları. Manav ürünlerinin detay sayfası yok. */
export function getProductDetailPath(product: ProductLinkInput): string {
  if (product.sales_channel === 'campaign_995') {
    return campaign995DetailPath(product.slug);
  }
  if (isMarketProduct(product)) return MARKET_PATH;
  return `/urunlerimiz/${product.slug}`;
}
