'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useRef,
} from 'react';
import { Product } from '@/types/product';
import type { StoredCustomBox } from '@/types/custom-box';
import { META_EVENT_NAMES } from '@/lib/meta/constants';
import { buildMetaEventId } from '@/lib/meta/eventId';
import { trackBrowserEvent } from '@/lib/meta/track-browser-event';
import { loadCartFromStorage, saveCartToStorage } from '@/lib/cart/storage';
import type { CustomBoxCatalogProduct } from '@/types/custom-box';
import {
  mergeCartItemsAfterBoxRemoved,
  mergeCartItemsWithFreshAddons,
} from '@/lib/custom-box/fresh-addon-cart';
import { sendGa4AddToCart, tryGa4 } from '@/lib/analytics/ga4-ecommerce';
import { isManavEnabled } from '@/lib/manav/is-manav-enabled';
import { isMarketProduct, marketBlockReason } from '@/lib/manav/market-product';
import { trackRetailAddToCart } from '@/lib/analytics/track-retail-add-to-cart';
import {
  metaContentIdsFromCustomBoxLines,
  metaUniqueContentIds,
} from '@/lib/meta/custom-box-tracking-ids';

interface CartItem {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
}

interface CartContextType {
  items: CartItem[];
  customBoxes: StoredCustomBox[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  increaseQuantity: (productId: string) => void;
  decreaseQuantity: (productId: string) => void;
  addCustomBox: (box: StoredCustomBox) => void;
  removeCustomBox: (boxId: string) => void;
  updateCustomBox: (box: StoredCustomBox) => void;
  /** Kutu oluşturucudaki taze enginarları tüm kutulara göre sepet satırlarına yansıtır */
  syncFreshAddonsFromBoxes: (
    boxes: StoredCustomBox[],
    freshCatalog: CustomBoxCatalogProduct[]
  ) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  /** Ürün + kutu (kutu indirimi sonrası) toplamı — kargo eşiği için */
  getTotalPrice: () => number;
  getProductSubtotal: () => number;
  getCustomBoxSubtotal: () => number;
  isMiniCartOpen: boolean;
  openMiniCart: () => void;
  closeMiniCart: () => void;
  toggleMiniCart: () => void;
  showCartAddedToast: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [customBoxes, setCustomBoxes] = useState<StoredCustomBox[]>([]);
  const [isMiniCartOpen, setIsMiniCartOpen] = useState(false);
  const [showCartAddedToast, setShowCartAddedToast] = useState(false);
  const [isCartHydrated, setIsCartHydrated] = useState(false);
  const cartToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleCartAddedToast = useCallback(() => {
    setShowCartAddedToast(true);
    if (cartToastTimerRef.current) clearTimeout(cartToastTimerRef.current);
    cartToastTimerRef.current = setTimeout(() => {
      setShowCartAddedToast(false);
      cartToastTimerRef.current = null;
    }, 2000);
  }, []);

  useEffect(() => {
    const loaded = loadCartFromStorage();
    // Pazar kapalıyken önceden eklenmiş manav ürünleri sepetten düşer.
    setItems(
      isManavEnabled()
        ? loaded.items
        : loaded.items.filter((item) => !isMarketProduct(item.product))
    );
    setCustomBoxes(loaded.customBoxes);
    setIsCartHydrated(true);
  }, []);

  useEffect(() => {
    if (!isCartHydrated) return;
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch('/api/products', { cache: 'no-store' });
        if (!response.ok) return;
        const body = await response.json();
        const catalog = Array.isArray(body?.products) ? body.products : [];
        const priceById = new Map<string, number>();
        for (const product of catalog) {
          const price = Number(product?.price);
          if (typeof product?.id === 'string' && Number.isFinite(price)) {
            priceById.set(product.id, price);
          }
        }
        if (cancelled || priceById.size === 0) return;
        setItems((current) => {
          let changed = false;
          const next = current.map((item) => {
            const price = priceById.get(item.product.id);
            if (price == null || price === item.product.price) return item;
            changed = true;
            return { ...item, product: { ...item.product, price } };
          });
          return changed ? next : current;
        });
      } catch {
        // Sipariş oluşturulurken fiyat sunucuda yeniden hesaplanır.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isCartHydrated]);

  // Manav ürünleri /api/products içinde yok; fiyat ve "bugün var" bilgisi ayrı uçtan gelir.
  useEffect(() => {
    if (!isCartHydrated || !items.some((item) => isMarketProduct(item.product))) return;
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch('/api/manav', { cache: 'no-store' });
        if (!response.ok) return;
        const body = await response.json();
        if (cancelled || !Array.isArray(body?.products)) return;
        const freshById = new Map<string, Partial<Product>>(
          body.products.map((product: Product) => [product.id, product])
        );
        setItems((current) =>
          current.map((item) => {
            if (!isMarketProduct(item.product)) return item;
            const fresh = freshById.get(item.product.id) ?? { is_active: false };
            return { ...item, product: { ...item.product, ...fresh } };
          })
        );
      } catch {
        // Sipariş oluşturulurken fiyat ve uygunluk sunucuda yeniden doğrulanır.
      }
    })();

    return () => {
      cancelled = true;
    };
    // Yalnızca kayıtlı sepet yüklendiğinde bir kez çalışır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCartHydrated]);

  useEffect(() => {
    if (!isCartHydrated) return;
    saveCartToStorage({ items, customBoxes });
  }, [items, customBoxes, isCartHydrated]);

  const getProductSubtotal = useCallback(() => {
    const WHOLESALE_VAT_RATE = 0.01;
    return items.reduce((total, item) => {
      const itemPrice = item.product.price || 0;
      const lineBase = itemPrice * item.quantity;
      const wholesaleVat = item.product.is_wholesale ? lineBase * WHOLESALE_VAT_RATE : 0;
      return total + lineBase + wholesaleVat;
    }, 0);
  }, [items]);

  const getCustomBoxSubtotal = useCallback(
    () => customBoxes.reduce((sum, box) => sum + box.finalPrice, 0),
    [customBoxes]
  );

  const getTotalPrice = useCallback(
    () => getProductSubtotal() + getCustomBoxSubtotal(),
    [getProductSubtotal, getCustomBoxSubtotal]
  );

  const addItem = (product: Product, quantity = 1) => {
    const emptyBefore = items.length === 0 && customBoxes.length === 0;
    const stockCap = Math.max(0, Math.floor(Number(product.stock) || 0));
    if (stockCap <= 0) return;
    if (isMarketProduct(product) && marketBlockReason(product)) return;

    const quantityAdded = Math.min(
      Math.max(1, Math.floor(quantity)),
      stockCap
    );

    setItems((prevItems) => {
      const existingItem = prevItems.find((item) => item.product.id === product.id);
      if (existingItem) {
        const nextQty = Math.min(
          existingItem.quantity + quantityAdded,
          stockCap > 0 ? stockCap : existingItem.quantity + quantityAdded
        );
        return prevItems.map((item) =>
          item.product.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [
        ...prevItems,
        {
          product,
          quantity: stockCap > 0 ? Math.min(quantityAdded, stockCap) : quantityAdded,
          imageUrl: product.image_url ?? null,
        },
      ];
    });

    trackRetailAddToCart(product, quantityAdded);

    if (emptyBefore) {
      setIsMiniCartOpen(true);
    } else {
      scheduleCartAddedToast();
    }
  };

  const syncFreshAddonsFromBoxes = useCallback(
    (boxes: StoredCustomBox[], freshCatalog: CustomBoxCatalogProduct[]) => {
      if (freshCatalog.length === 0) return;
      setItems((prev) => mergeCartItemsWithFreshAddons(prev, boxes, freshCatalog));
    },
    []
  );

  const addCustomBox = (box: StoredCustomBox) => {
    const emptyBefore = items.length === 0 && customBoxes.length === 0;
    setCustomBoxes((prev) => [...prev, box]);

    const catalogIds = metaUniqueContentIds(
      metaContentIdsFromCustomBoxLines(box.lines)
    );
    const eventId = buildMetaEventId(META_EVENT_NAMES.ADD_TO_CART, `box_${box.id}`);
    trackBrowserEvent(META_EVENT_NAMES.ADD_TO_CART, eventId, {
      content_ids: catalogIds.length ? catalogIds : [box.id],
      content_name: box.label,
      content_type: 'product',
      value: box.finalPrice,
      currency: 'TRY',
    });
    tryGa4((gtag) => {
      sendGa4AddToCart(gtag, {
        itemId: `custom_box_${box.id}`,
        itemName: box.label,
        price: box.finalPrice,
        quantity: 1,
      });
    });

    if (emptyBefore) {
      setIsMiniCartOpen(true);
    } else {
      scheduleCartAddedToast();
    }
  };

  const removeCustomBox = (boxId: string) => {
    setCustomBoxes((prev) => {
      const next = prev.filter((b) => b.id !== boxId);
      setItems((cartItems) => mergeCartItemsAfterBoxRemoved(cartItems, next));
      return next;
    });
  };

  const updateCustomBox = (box: StoredCustomBox) => {
    setCustomBoxes((prev) => prev.map((b) => (b.id === box.id ? box : b)));
  };

  const removeItem = (productId: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.product.id !== productId));
  };

  const increaseQuantity = (productId: string) => {
    setItems((prevItems) =>
      prevItems.map((item) =>
        item.product.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const decreaseQuantity = (productId: string) => {
    setItems((prevItems) => {
      const item = prevItems.find((i) => i.product.id === productId);
      if (item && item.quantity > 1) {
        return prevItems.map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i
        );
      }
      return prevItems.filter((i) => i.product.id !== productId);
    });
  };

  const clearCart = () => {
    setItems([]);
    setCustomBoxes([]);
  };

  const getTotalItems = () =>
    items.reduce((total, item) => total + item.quantity, 0) +
    customBoxes.reduce((total, box) => total + box.capacity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        customBoxes,
        addItem,
        removeItem,
        increaseQuantity,
        decreaseQuantity,
        addCustomBox,
        removeCustomBox,
        updateCustomBox,
        syncFreshAddonsFromBoxes,
        clearCart,
        getTotalItems,
        getTotalPrice,
        getProductSubtotal,
        getCustomBoxSubtotal,
        isMiniCartOpen,
        openMiniCart: () => setIsMiniCartOpen(true),
        closeMiniCart: () => setIsMiniCartOpen(false),
        toggleMiniCart: () => setIsMiniCartOpen((prev) => !prev),
        showCartAddedToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}