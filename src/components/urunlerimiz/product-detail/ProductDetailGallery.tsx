'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { ZoomIn } from 'lucide-react';
import ProductImageSlider from '@/components/ProductImageSlider';
import PromoSeal from '@/components/urunlerimiz/PromoSeal';
import ProductDetailImageLightbox from '@/components/urunlerimiz/product-detail/ProductDetailImageLightbox';
import { useSiteHeaderOffset } from '@/components/urunlerimiz/product-detail/useSiteHeaderOffset';

type ProductDetailGalleryProps = {
  images: Array<string | null | undefined>;
  alt: string;
  showPromoSeal?: boolean;
};

export default function ProductDetailGallery({
  images,
  alt,
  showPromoSeal = false,
}: ProductDetailGalleryProps) {
  const validImages = useMemo(
    () => (Array.isArray(images) ? images : []).filter((img): img is string => !!img?.trim()),
    [images]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const headerOffset = useSiteHeaderOffset();
  const stickyTop = headerOffset > 0 ? headerOffset + 12 : undefined;

  return (
    <div
      className="w-full min-w-0 max-w-[540px] lg:sticky lg:self-start"
      style={stickyTop !== undefined ? { top: stickyTop } : undefined}
    >
      <button
        type="button"
        onClick={() => validImages.length > 0 && setLightboxOpen(true)}
        disabled={validImages.length === 0}
        className="group relative aspect-square w-full overflow-hidden bg-white text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2 disabled:cursor-default"
        aria-label={validImages.length > 0 ? 'Ürün görselini büyüt' : undefined}
      >
        {validImages.length > 0 ? (
          <>
            <div className={showPromoSeal ? 'absolute inset-x-4 top-14 bottom-3 md:inset-x-6 md:top-16 md:bottom-4' : 'absolute inset-0'}>
              <ProductImageSlider
                images={validImages}
                alt={alt}
                sizes="(max-width: 1024px) 100vw, 540px"
                className="h-full w-full pointer-events-none"
                imageClassName="object-contain"
                showDotPager={false}
                activeIndex={activeIndex}
                onActiveIndexChange={setActiveIndex}
              />
            </div>
            {showPromoSeal && <PromoSeal size="detail" />}
            <span
              className="pointer-events-none absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#35452E] shadow-sm ring-1 ring-[#E8E2D8]/80 transition-colors group-hover:bg-[#F7F3E8] md:bottom-4 md:right-4"
              aria-hidden
            >
              <ZoomIn className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-base text-[#242424]/45">
            Görsel yok
          </div>
        )}
      </button>

      {validImages.length > 1 && (
        <ul
          className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
          aria-label="Ürün görselleri"
        >
          {validImages.map((src, index) => {
            const selected = index === activeIndex;
            return (
              <li key={`${src}-${index}`} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 bg-white transition-colors md:h-[72px] md:w-[72px] ${
                    selected ? 'border-[#35452E]' : 'border-[#E8E2D8] hover:border-[#B59A62]/60'
                  }`}
                  aria-label={`Görsel ${index + 1}`}
                  aria-current={selected ? 'true' : undefined}
                >
                  <Image src={src} alt="" fill className="object-contain p-0.5" sizes="72px" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ProductDetailImageLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={validImages}
        alt={alt}
        activeIndex={activeIndex}
        onActiveIndexChange={setActiveIndex}
      />
    </div>
  );
}