'use client';

import { useOnlinePaymentDiscountConfig } from '@/components/payment/OnlinePaymentDiscountNotice';

/** Ürünler sayfası — küçük banner değil, belirgin bilgi şeridi */
export default function ProductsOnlineDiscountCallout() {
  const { active, marketingLine, previewMode } = useOnlinePaymentDiscountConfig();

  if (!active || !marketingLine) return null;

  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-[#35452E]/25 bg-[#F0E5D5]/60 px-4 py-3 shadow-sm"
      role="status"
    >
      <span
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#35452E] text-white"
        aria-hidden
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      </span>
      <div className="min-w-0 flex-1 text-sm text-[#242424]">
        <p className="font-semibold text-[#35452E]">
          {marketingLine}
          {previewMode && (
            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
              Yerel önizleme
            </span>
          )}
        </p>
        <p className="mt-0.5 leading-snug text-[#242424]/85">
          İndirim yalnızca ürün tutarına uygulanır; kargo ücreti değişmez. Ödeme adımında
          &quot;Online Kartla Güvenli Ödeme&quot; seçeneğini kullanın.
        </p>
      </div>
    </div>
  );
}