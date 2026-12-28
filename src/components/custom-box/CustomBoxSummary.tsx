'use client';

import Image from 'next/image';
import { useMemo } from 'react';
import {
  customBoxSelectionHasPendingPrices,
  unitJarPriceForCalculation,
} from '@/lib/custom-box/catalog-pricing';
import { calculateCustomBoxPricing, countSelectedJars } from '@/lib/custom-box/pricing';
import { formatTurkishLira } from '@/lib/format/currency';
import { calculateOnlinePaymentDiscountAmount } from '@/lib/payment/online-discount-math';
import { useOnlinePaymentDiscountConfig } from '@/components/payment/OnlinePaymentDiscountNotice';
import type { CustomBoxCatalogProduct, CustomBoxSizeConfig } from '@/types/custom-box';
import JarSilhouetteIcon from './JarSilhouetteIcon';
import FreeShippingProgressBar from '@/components/cart/FreeShippingProgressBar';
import { getCustomBoxSummaryHeading } from '@/lib/custom-box/box-size-marketing';

type CustomBoxSummaryProps = {
  size: CustomBoxSizeConfig | null;
  lines: Record<string, number>;
  unitPrices: Record<string, number | null>;
  retailUnitPrices?: Record<string, number | null>;
  products?: CustomBoxCatalogProduct[];
  addonLines?: Record<string, number>;
  addonProducts?: CustomBoxCatalogProduct[];
  addonUnitPrices?: Record<string, number | null>;
  shippingEligibleSubtotal?: number;
  /** Sepet tutarı (oluşturulan kutu hariç) — ücretsiz kargo mesajı ayrımı */
  cartEligibleSubtotal?: number;
  freeShippingWithCurrentBox?: boolean;
  /** Boş kutu önizlemesinde ücretsiz kargo mesajını gizlemek için */
  showShippingProgress?: boolean;
  /** Mobil alt çubuk: kısa özet */
  minimal?: boolean;
  compact?: boolean;
  children?: React.ReactNode;
};

function buildFilledJarOrder(
  lines: Record<string, number>,
  products: CustomBoxCatalogProduct[]
): string[] {
  const order: string[] = [];
  const sorted = [...products].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const p of sorted) {
    const qty = lines[p.id] ?? 0;
    for (let i = 0; i < qty; i++) order.push(p.id);
  }
  return order;
}

export default function CustomBoxSummary({
  size,
  lines,
  unitPrices,
  retailUnitPrices = {},
  products = [],
  addonLines = {},
  addonProducts = [],
  addonUnitPrices = {},
  shippingEligibleSubtotal = 0,
  cartEligibleSubtotal,
  freeShippingWithCurrentBox = false,
  showShippingProgress = true,
  minimal = false,
  compact = false,
  children,
}: CustomBoxSummaryProps) {
  const {
    active: onlineActive,
    percent: onlinePercent,
    maxAmount: onlineMax,
    minCartAmount: onlineMin,
    marketingLine: onlineMarketingLine,
  } = useOnlinePaymentDiscountConfig();

  const pricingLines = useMemo(() => {
    if (!size) return [];
    return Object.entries(lines)
      .filter(([, qty]) => qty > 0)
      .map(([id, quantity]) => ({
        unitJarPrice: unitJarPriceForCalculation(unitPrices, id),
        retailUnitPrice: retailUnitPrices[id] ?? null,
        quantity,
      }));
  }, [size, lines, unitPrices, retailUnitPrices]);

  const pricing = useMemo(
    () => calculateCustomBoxPricing(pricingLines),
    [pricingLines]
  );

  const onlineSavings = useMemo(() => {
    if (!onlineActive || onlinePercent <= 0 || pricing.finalPrice <= 0) return 0;
    return calculateOnlinePaymentDiscountAmount(
      pricing.finalPrice,
      onlinePercent,
      onlineMax,
      onlineMin
    );
  }, [onlineActive, onlinePercent, onlineMax, onlineMin, pricing.finalPrice]);

  if (!size) {
    return (
      <div className="rounded-lg bg-[#F7F3E8] p-4 text-sm text-[#242424]/80">
        Kutu boyutu seçin.
      </div>
    );
  }

  const selected = countSelectedJars(lines);
  const remaining = Math.max(0, size.capacity - selected);
  const showSavingsRow = pricing.savingsAmount > 0.005;
  const pricingPending = customBoxSelectionHasPendingPrices(lines, unitPrices);

  const filledOrder = buildFilledJarOrder(lines, products);
  const lineItems = products
    .filter((p) => (lines[p.id] ?? 0) > 0)
    .map((p) => ({
      id: p.id,
      name: p.displayName,
      imageUrl: p.imageUrl,
      quantity: lines[p.id] ?? 0,
    }));

  const addonLineItems = addonProducts
    .filter((p) => (addonLines[p.id] ?? 0) > 0)
    .map((p) => ({
      id: p.id,
      name: p.displayName,
      imageUrl: p.imageUrl,
      quantity: addonLines[p.id] ?? 0,
    }));

  const addonPricingPending = customBoxSelectionHasPendingPrices(addonLines, addonUnitPrices);

  const freshAddonTotal = Object.entries(addonLines).reduce((sum, [id, qty]) => {
    if (qty <= 0) return sum;
    const unit = addonUnitPrices[id];
    if (unit == null || !Number.isFinite(unit)) return sum;
    return sum + unit * qty;
  }, 0);

  return (
    <div className={`rounded-lg bg-[#F7F3E8] ${compact ? 'p-3' : 'p-4 md:p-5'}`}>
      <h2 className={`font-playfair font-semibold text-[#242424] ${compact ? 'text-lg' : 'text-xl'}`}>
        {getCustomBoxSummaryHeading(size.capacity)}
      </h2>
      <p className="mt-1 text-sm text-[#242424]/85">
        <span className="font-semibold text-[#35452E]">{selected}</span> / {size.capacity} kavanoz seçildi
        {remaining > 0 ? (
          <>
            {' '}
            · <span className="font-medium">{remaining} kavanoz kaldı</span>
          </>
        ) : (
          ' · Kutu tamam'
        )}
      </p>

      {!minimal && (
        <div
          className={`mt-3 flex flex-wrap justify-center gap-1.5 ${compact ? 'gap-1' : 'gap-2'}`}
          aria-label="Kutu kavanoz yerleşimi"
        >
          {Array.from({ length: size.capacity }).map((_, index) => {
            const filled = index < filledOrder.length;
            return (
              <JarSilhouetteIcon
                key={index}
                filled={filled}
                size={compact ? 'sm' : 'md'}
              />
            );
          })}
        </div>
      )}

      {!minimal && lineItems.length > 0 && (
        <ul
          className={`mt-3 space-y-2 border-t border-[#E8E2D8]/80 pt-3 ${
            compact ? 'text-xs' : 'text-sm'
          } text-[#242424]`}
        >
          {lineItems.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" fill sizes="40px" className="object-contain p-0.5" />
                ) : null}
              </div>
              <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
              <span className="shrink-0 font-semibold text-[#35452E]">×{item.quantity}</span>
            </li>
          ))}
        </ul>
      )}

      {!minimal && addonLineItems.length > 0 && (
        <div className="mt-3 border-t border-[#E8E2D8]/80 pt-3">
          <p className={`font-semibold text-[#35452E] ${compact ? 'text-xs' : 'text-sm'}`}>
            Taze Enginarlar (kutu dışı ek)
          </p>
          <ul className={`mt-2 space-y-2 ${compact ? 'text-xs' : 'text-sm'} text-[#242424]`}>
            {addonLineItems.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-white">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" fill sizes="40px" className="object-contain p-0.5" />
                  ) : null}
                </div>
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                <span className="shrink-0 font-semibold text-[#35452E]">×{item.quantity}</span>
              </li>
            ))}
          </ul>
          {addonPricingPending ? (
            <p className={`mt-2 text-[#242424]/85 ${compact ? 'text-xs' : 'text-sm'}`}>
              Taze enginar ekleri: <span className="font-medium">Fiyat belirlenecek</span>
            </p>
          ) : freshAddonTotal > 0 ? (
            <div
              className={`mt-2 flex justify-between gap-2 font-medium text-[#242424] ${
                compact ? 'text-xs' : 'text-sm'
              }`}
            >
              <span>Taze enginar toplamı</span>
              <span className="text-[#35452E]">{formatTurkishLira(freshAddonTotal)}</span>
            </div>
          ) : null}
        </div>
      )}

      {minimal ? (
        selected > 0 ? (
          <p className="mt-2 text-base font-bold text-[#35452E]">
            {pricingPending ? 'Fiyat belirlenecek' : formatTurkishLira(pricing.finalPrice)}
          </p>
        ) : null
      ) : pricingPending ? (
        <p className={`mt-3 font-semibold text-[#242424] ${compact ? 'text-sm' : 'text-base'}`}>
          Seçilen ürünler için kutu fiyatları henüz tanımlanmadı. Toplam:{' '}
          <span className="text-[#35452E]">Fiyat belirlenecek</span>
        </p>
      ) : (
        <dl className={`mt-3 space-y-1.5 text-[#242424] ${compact ? 'text-xs' : 'text-sm'}`}>
          <div className="flex justify-between gap-2">
            <dt>Tekli fiyat toplamı</dt>
            <dd className="font-medium">{formatTurkishLira(pricing.compareAtSubtotal)}</dd>
          </div>
          {showSavingsRow && (
            <div className="flex justify-between gap-2 text-[#35452E]">
              <dt className="font-medium">
                Tasarruf
                {pricing.effectiveDiscountPercent > 0
                  ? ` (%${pricing.effectiveDiscountPercent})`
                  : ''}
              </dt>
              <dd className="font-bold">−{formatTurkishLira(pricing.savingsAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-2 border-t border-[#E8E2D8] pt-2 text-base font-bold md:text-lg">
            <dt>Kutu toplamı</dt>
            <dd className="text-[#35452E]">{formatTurkishLira(pricing.finalPrice)}</dd>
          </div>
        </dl>
      )}

      {!minimal && onlineSavings > 0.005 && (
        <p className="mt-2 text-xs text-[#242424]/85 md:text-sm">
          Online kartla ödeyerek ekstra{' '}
          <span className="font-semibold text-[#35452E]">{formatTurkishLira(onlineSavings)}</span> tasarruf
          edin (ödeme adımında).
        </p>
      )}

      {showShippingProgress && shippingEligibleSubtotal > 0 && !minimal && (
        <div className="mt-3">
          <FreeShippingProgressBar
            eligibleProductSubtotal={shippingEligibleSubtotal}
            cartEligibleProductSubtotal={cartEligibleSubtotal}
            freeShippingWithCurrentBox={freeShippingWithCurrentBox}
            pendingBoxCapacity={size.capacity}
            compact={compact}
          />
        </div>
      )}

      {children}
    </div>
  );
}

export function isCustomBoxComplete(
  size: CustomBoxSizeConfig | null,
  lines: Record<string, number>
): boolean {
  if (!size) return false;
  return countSelectedJars(lines) === size.capacity;
}

export function useCustomBoxPricing(
  size: CustomBoxSizeConfig | null,
  lines: Record<string, number>,
  unitPrices: Record<string, number | null>,
  retailUnitPrices: Record<string, number | null> = {}
) {
  return useMemo(() => {
    if (!size) {
      return {
        finalPrice: 0,
        subtotalBeforeDiscount: 0,
        discountAmount: 0,
        pricingPending: false,
        savingsAmount: 0,
        compareAtSubtotal: 0,
      };
    }
    const pricingLines = Object.entries(lines)
      .filter(([, qty]) => qty > 0)
      .map(([id, quantity]) => ({
        unitJarPrice: unitJarPriceForCalculation(unitPrices, id),
        retailUnitPrice: retailUnitPrices[id] ?? null,
        quantity,
      }));
    const pricing = calculateCustomBoxPricing(pricingLines);
    return {
      ...pricing,
      pricingPending: customBoxSelectionHasPendingPrices(lines, unitPrices),
    };
  }, [size, lines, unitPrices, retailUnitPrices]);
}