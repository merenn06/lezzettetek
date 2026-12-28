'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useCart } from '@/contexts/CartContext';
import {
  resolveFreeShippingPromoCart,
  type FreeShippingPromoCartState,
} from '@/lib/shipping/free-shipping-promo';

const FreeShippingPromoContext = createContext(false);

/** setTimeout üst sınırı (yaklaşık 24,8 gün) */
const MAX_TIMEOUT_MS = 2_147_483_647;
const RETRY_MS = 5_000;

type FreeShippingPromoProviderProps = {
  /** Sayfa üretilirken sunucuda hesaplanır. Statik sayfada eskiyebilir; açılışta doğrulanır. */
  initialActive: boolean;
  children: ReactNode;
};

export function FreeShippingPromoProvider({
  initialActive,
  children,
}: FreeShippingPromoProviderProps) {
  const [active, setActive] = useState(initialActive);

  useEffect(() => {
    let cancelled = false;
    let confirmed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = (run: () => void, delayMs: number) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, Math.min(delayMs, MAX_TIMEOUT_MS));
    };

    const refresh = async () => {
      try {
        const response = await fetch('/api/shipping/promo', { cache: 'no-store' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = (await response.json()) as { active?: unknown; remainingMs?: unknown };
        if (cancelled) return;
        const nextActive = body.active === true;
        confirmed = true;
        setActive(nextActive);
        const remainingMs = Number(body.remainingMs);
        if (nextActive && remainingMs > 0) {
          schedule(() => {
            if (remainingMs <= MAX_TIMEOUT_MS) setActive(false);
            void refresh();
          }, remainingMs);
        }
      } catch {
        if (cancelled || confirmed) return;
        // Doğrulanamayan kampanyada ücretsiz kargo sözü verilmez.
        setActive(false);
        schedule(() => void refresh(), RETRY_MS);
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };

    void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <FreeShippingPromoContext.Provider value={active}>{children}</FreeShippingPromoContext.Provider>
  );
}

export function useFreeShippingPromoActive(): boolean {
  return useContext(FreeShippingPromoContext);
}

/** Sepetteki ürün ve kutulara göre kampanya durumu */
export function useCartFreeShippingPromo(): FreeShippingPromoCartState {
  const promoActive = useFreeShippingPromoActive();
  const { items, customBoxes } = useCart();
  return useMemo(
    () => resolveFreeShippingPromoCart({ promoActive, lines: items, boxes: customBoxes }),
    [promoActive, items, customBoxes]
  );
}
