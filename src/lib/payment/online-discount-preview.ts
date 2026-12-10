import type { OnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-math';
import { formatOnlinePaymentAdvantageLine } from '@/lib/payment/online-discount-marketing';

/** Yerel önizleme — üretimde asla aktif olmaz. Gerçek indirimli sipariş/ödeme yok. */
export function isOnlinePaymentDiscountLocalPreview(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  return (
    process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW === '1' ||
    process.env.NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW === '1'
  );
}

export const PREVIEW_ONLINE_PAYMENT_DISCOUNT: OnlinePaymentDiscountSettings = {
  isEnabled: true,
  discountPercent: 3,
  maxDiscountAmount: null,
  minCartAmount: 0,
  liveActivated: true,
};

export type PublicOnlinePaymentDiscountPayload = {
  success: boolean;
  active: boolean;
  percent: number;
  maxAmount: number | null;
  unlimitedMax: boolean;
  minCartAmount: number;
  marketingLine: string;
  previewMode: boolean;
};

export function getStorefrontOnlinePaymentDiscountSettings(
  live: OnlinePaymentDiscountSettings
): OnlinePaymentDiscountSettings {
  if (isOnlinePaymentDiscountLocalPreview()) {
    return PREVIEW_ONLINE_PAYMENT_DISCOUNT;
  }
  return live;
}

function storefrontActive(settings: OnlinePaymentDiscountSettings): boolean {
  return settings.isEnabled && settings.liveActivated;
}

export function buildPublicOnlinePaymentDiscountPayload(
  settings: OnlinePaymentDiscountSettings
): PublicOnlinePaymentDiscountPayload {
  const previewMode = isOnlinePaymentDiscountLocalPreview();
  const active = storefrontActive(settings);
  const percent = active ? settings.discountPercent : 0;
  const maxAmount = active ? settings.maxDiscountAmount : null;
  const unlimitedMax = active && settings.maxDiscountAmount === null;
  return {
    success: true,
    active,
    percent,
    maxAmount,
    unlimitedMax,
    minCartAmount: active ? settings.minCartAmount : 0,
    marketingLine:
      active && percent > 0
        ? formatOnlinePaymentAdvantageLine(percent, settings.maxDiscountAmount)
        : '',
    previewMode,
  };
}