import type { Campaign995PackageRow, Campaign995PackageView } from '@/types/campaign995-package';
import type { Product } from '@/types/product';
import { resolveCampaign995ImageUrl } from '@/lib/campaign995/resolve-image-url';

function rowToProduct(row: Campaign995PackageRow): Product | null {
  const p = row.product;
  if (!p?.id) return null;

  const resolvedImage =
    resolveCampaign995ImageUrl(row.slug, row.image_url, p.image_url) ?? '';

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(p.price) || Number(row.price) || 995,
    stock: typeof p.stock === 'number' ? p.stock : 100,
    description: p.description ?? '995 TL kampanya paketi',
    image_url: resolvedImage,
    image_url_2: null,
    compare_at_price:
      typeof p.compare_at_price === 'number' ? p.compare_at_price : null,
    unit_price_text: null,
    content: null,
    origin: null,
    is_active: p.is_active ?? true,
    sales_channel: p.sales_channel ?? 'campaign_995',
  };
}

export function mapCampaign995RowToView(row: Campaign995PackageRow): Campaign995PackageView | null {
  const cartProduct = rowToProduct(row);
  if (!cartProduct) return null;

  const displayImage = resolveCampaign995ImageUrl(
    row.slug,
    row.image_url,
    row.product?.image_url ?? null
  );

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    packQuantity: row.pack_quantity,
    quantityLabel: row.quantity_label,
    price: Number(row.price) || 995,
    image: displayImage,
    section: row.section,
    cardStyle: row.card_style,
    cartProduct,
  };
}
