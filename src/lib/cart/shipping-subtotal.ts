import type { Product } from '@/types/product';

type CartLine = {
  product: Product;
  quantity: number;
};

const WHOLESALE_VAT_RATE = 0.01;

/** Ücretsiz kargo eşiği için sepet ürün toplamı (CartContext ile uyumlu). */
export function getEligibleProductSubtotalForShipping(items: CartLine[]): number {
  return items.reduce((total, item) => {
    const itemPrice = item.product.price || 0;
    const lineBase = itemPrice * item.quantity;
    const wholesaleVat = item.product.is_wholesale ? lineBase * WHOLESALE_VAT_RATE : 0;
    return total + lineBase + wholesaleVat;
  }, 0);
}