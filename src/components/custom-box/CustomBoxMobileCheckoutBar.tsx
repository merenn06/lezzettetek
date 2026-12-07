'use client';

import { ChevronUp } from 'lucide-react';
import { formatTurkishLira } from '@/lib/format/currency';

type CustomBoxMobileCheckoutBarProps = {
  selectedJars: number;
  capacity: number;
  finalPrice: number;
  pricingPending?: boolean;
  submitLabel: string;
  submitDisabled: boolean;
  summaryOpen?: boolean;
  onOpenSummary: () => void;
  onSubmit: () => void;
};

export default function CustomBoxMobileCheckoutBar({
  selectedJars,
  capacity,
  finalPrice,
  pricingPending = false,
  submitLabel,
  submitDisabled,
  summaryOpen = false,
  onOpenSummary,
  onSubmit,
}: CustomBoxMobileCheckoutBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8E2D8] bg-white/98 backdrop-blur-sm lg:hidden">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onOpenSummary}
          className="min-w-0 flex-1 text-left"
          aria-expanded={summaryOpen}
        >
          <p className="text-xs font-medium text-[#242424]/75">
            {selectedJars}/{capacity} kavanoz
          </p>
          <p className="text-lg font-bold text-[#35452E]">
            {selectedJars > 0
              ? pricingPending
                ? 'Fiyat belirlenecek'
                : formatTurkishLira(finalPrice)
              : '—'}
          </p>
          <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-semibold text-[#35452E] underline decoration-[#35452E]/30">
            Kutu özetini gör
            <ChevronUp className="h-3.5 w-3.5" aria-hidden />
          </span>
        </button>
        <button
          type="button"
          disabled={submitDisabled}
          onClick={onSubmit}
          className="shrink-0 rounded-lg bg-[#35452E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2a3724] disabled:cursor-not-allowed disabled:opacity-45 min-h-[48px] max-w-[48%] text-center leading-tight"
        >
          {submitLabel}
        </button>
      </div>
    </div>
  );
}