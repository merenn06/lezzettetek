'use client';

import { useCallback, useEffect } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useSuppressMobileShopFab } from '@/contexts/SiteChromeContext';

type ProductDetailImageLightboxProps = {
  open: boolean;
  onClose: () => void;
  images: string[];
  alt: string;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
};

export default function ProductDetailImageLightbox({
  open,
  onClose,
  images,
  alt,
  activeIndex,
  onActiveIndexChange,
}: ProductDetailImageLightboxProps) {
  useSuppressMobileShopFab(open);
  const hasMany = images.length > 1;

  const goPrev = useCallback(() => {
    if (!hasMany) return;
    onActiveIndexChange((activeIndex - 1 + images.length) % images.length);
  }, [activeIndex, hasMany, images.length, onActiveIndexChange]);

  const goNext = useCallback(() => {
    if (!hasMany) return;
    onActiveIndexChange((activeIndex + 1) % images.length);
  }, [activeIndex, hasMany, images.length, onActiveIndexChange]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, goPrev, goNext]);

  if (!open || images.length === 0) return null;

  const src = images[activeIndex] ?? images[0];

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#242424]/95"
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} — büyütülmüş görsel`}
    >
      <div className="flex shrink-0 items-center justify-end p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label="Görseli kapat"
        >
          <X className="h-7 w-7" strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          className="absolute inset-0 z-0 cursor-zoom-out"
          onClick={onClose}
          aria-label="Kapat"
        />

        {hasMany && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            className="absolute left-1 z-10 inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50 md:left-4"
            aria-label="Önceki görsel"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
        )}

        <div className="relative z-[1] h-[min(78vh,720px)] w-full max-w-4xl">
          <Image
            src={src}
            alt={alt}
            fill
            className="object-contain pointer-events-none select-none"
            sizes="100vw"
            priority
          />
        </div>

        {hasMany && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            className="absolute right-1 z-10 inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-lg bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50 md:right-4"
            aria-label="Sonraki görsel"
          >
            <ChevronRight className="h-8 w-8" />
          </button>
        )}
      </div>

      {hasMany && (
        <p className="pb-3 text-center text-sm text-white/80">
          {activeIndex + 1} / {images.length}
        </p>
      )}
    </div>
  );
}