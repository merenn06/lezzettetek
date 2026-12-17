'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { StoredCustomBox } from '@/types/custom-box';

type CartCustomBoxCardProps = {
  box: StoredCustomBox;
  onRemove: () => void;
  compact?: boolean;
  /** Mini sepet: kutu içeriğini göster */
  showBoxContents?: boolean;
  /** Sepet listesinde çerçevesiz */
  plain?: boolean;
  /** Ödeme özeti: kaldır / düzenle gizle */
  readOnly?: boolean;
  priceClassName?: string;
};

export default function CartCustomBoxCard({
  box,
  onRemove,
  compact = false,
  showBoxContents = false,
  plain = false,
  readOnly = false,
  priceClassName,
}: CartCustomBoxCardProps) {
  const formatPrice = (n: number) =>
    n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const shellClass = plain
    ? ''
    : compact && showBoxContents
      ? 'rounded-lg border border-[#E8E2D8] bg-white p-3'
      : `rounded-lg border border-[#E8E2D8] bg-white ${compact ? 'p-3' : 'p-4 md:p-5'}`;

  return (
    <div className={shellClass}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className={`retail-product-name ${compact ? 'text-sm' : 'text-base'}`}>
            {box.capacity}&apos;lı Kendi Lezzet Kutum
          </h3>
          <p className="text-xs text-[#242424]">
            %{box.discountPercent} kutu indirimi (
            <span className="retail-discount">−{formatPrice(box.discountAmount)} ₺</span>)
          </p>
        </div>
        {!readOnly ? (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs font-medium text-[#242424]/60 hover:text-red-700"
          >
            Kaldır
          </button>
        ) : null}
      </div>

      {showBoxContents ? (
        <details className="mt-2 group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-[#35452E] [&::-webkit-details-marker]:hidden">
            <span>Kutu içeriği ({box.lines.length} çeşit)</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#35452E] transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <ul className="mt-2 space-y-2 border-t border-[#E8E2D8]/60 pt-2">
            {box.lines.map((line) => (
              <li key={`${line.boxProductId}-${line.displayName}`} className="flex items-center gap-2">
                <div
                  className={`relative shrink-0 overflow-hidden rounded bg-white ${
                    compact && showBoxContents ? 'h-10 w-10' : 'h-9 w-9'
                  }`}
                >
                  {line.imageUrl ? (
                    <Image
                      src={line.imageUrl}
                      alt=""
                      fill
                      sizes={compact && showBoxContents ? '40px' : '36px'}
                      className="object-contain p-0.5"
                    />
                  ) : null}
                </div>
                <span className="min-w-0 flex-1 text-xs leading-snug text-[#242424]">
                  <span className="font-semibold text-[#35452E]">{line.quantity}×</span> {line.displayName}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <ul className="mt-2 space-y-0.5 text-xs text-[#242424]/85">
          {box.lines.map((line) => (
            <li key={`${line.boxProductId}-${line.displayName}`}>
              {line.quantity} × {line.displayName}
            </li>
          ))}
        </ul>
      )}

      <p
        className={
          priceClassName
            ? `mt-2 ${priceClassName}`
            : `retail-amount mt-2 ${compact ? 'text-sm' : 'text-base'}`
        }
      >
        {formatPrice(box.finalPrice)} ₺
      </p>
      {!readOnly ? (
        <Link
          href={`/kendi-kutunu-olustur?edit=${box.id}`}
          className="mt-2 inline-block text-xs font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2"
        >
          Kutuyu düzenle
        </Link>
      ) : null}
    </div>
  );
}