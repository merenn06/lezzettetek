import type { Product } from '@/types/product';
import type { StoredCustomBox } from '@/types/custom-box';

export const CART_STORAGE_KEY = 'tek-lezzet-cart-v2';
const LEGACY_CART_STORAGE_KEY = 'tek-lezzet-cart-v1';

export type StoredCartItem = {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
};

export type StoredCartPayload = {
  items: StoredCartItem[];
  customBoxes: StoredCustomBox[];
};

function isValidProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object') return false;
  const p = value as Product;
  return (
    typeof p.id === 'string' &&
    p.id.length > 0 &&
    typeof p.slug === 'string' &&
    p.slug.length > 0 &&
    typeof p.name === 'string' &&
    typeof p.price === 'number' &&
    !Number.isNaN(p.price) &&
    typeof p.stock === 'number' &&
    typeof p.description === 'string' &&
    typeof p.image_url === 'string'
  );
}

function isValidCartItem(value: unknown): value is StoredCartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as StoredCartItem;
  if (!isValidProduct(item.product)) return false;
  if (typeof item.quantity !== 'number' || item.quantity <= 0) return false;
  if (
    item.imageUrl !== undefined &&
    item.imageUrl !== null &&
    typeof item.imageUrl !== 'string'
  ) {
    return false;
  }
  return true;
}

function isValidCustomBox(value: unknown): value is StoredCustomBox {
  if (!value || typeof value !== 'object') return false;
  const box = value as StoredCustomBox;
  return (
    typeof box.id === 'string' &&
    typeof box.sizeId === 'string' &&
    typeof box.capacity === 'number' &&
    typeof box.finalPrice === 'number' &&
    Array.isArray(box.lines)
  );
}

/** @internal — birim testleri için */
export function parseLegacyCartPayload(raw: string): StoredCartPayload {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { items: parsed.filter(isValidCartItem), customBoxes: [] };
    }
    return { items: [], customBoxes: [] };
  } catch {
    return { items: [], customBoxes: [] };
  }
}

export function loadCartFromStorage(): StoredCartPayload {
  if (typeof window === 'undefined') {
    return { items: [], customBoxes: [] };
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as StoredCartPayload;
        return {
          items: Array.isArray(obj.items) ? obj.items.filter(isValidCartItem) : [],
          customBoxes: Array.isArray(obj.customBoxes)
            ? obj.customBoxes.filter(isValidCustomBox)
            : [],
        };
      }
    }

    const legacy = window.localStorage.getItem(LEGACY_CART_STORAGE_KEY);
    if (legacy) {
      const migrated = parseLegacyCartPayload(legacy);
      saveCartToStorage(migrated);
      window.localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
      return migrated;
    }

    return { items: [], customBoxes: [] };
  } catch {
    return { items: [], customBoxes: [] };
  }
}

export function saveCartToStorage(payload: StoredCartPayload): void {
  if (typeof window === 'undefined') return;

  try {
    if (payload.items.length === 0 && payload.customBoxes.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // quota / private mode
  }
}