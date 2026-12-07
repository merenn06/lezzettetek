/**
 * @deprecated Prefer `online-discount-math` in Client Components and
 * `online-discount-settings.server` for DB reads. Re-exports preserve existing server imports.
 */
export {
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  type OnlinePaymentDiscountParams,
  type OnlinePaymentDiscountSettings,
  calculateOnlinePaymentDiscountAmount,
  isOnlinePaymentDiscountActive,
  resolveOnlinePaymentDiscountParams,
  resolveOnlinePaymentDiscountPercent,
  resolveOnlinePaymentDiscountPercentForOrder,
} from '@/lib/payment/online-discount-math';

export {
  fetchOnlinePaymentDiscountSettings,
  clearOnlinePaymentDiscountSettingsCache,
} from '@/lib/payment/online-discount-settings.server';