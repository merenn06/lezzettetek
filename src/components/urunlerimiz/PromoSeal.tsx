export const PROMO_SEAL_PRODUCT_SLUG = '4-adet-5li-enginar';

export function productHasPromoSeal(product: { slug?: string | null }): boolean {
  return product.slug === PROMO_SEAL_PRODUCT_SLUG;
}

type PromoSealProps = {
  size?: 'card' | 'detail';
};

export default function PromoSeal({ size = 'card' }: PromoSealProps) {
  const sizeClass =
    size === 'detail'
      ? 'left-1.5 top-1.5 px-2 py-1 text-[11px] tracking-[0.12em] md:left-2 md:top-2 md:px-2.5 md:py-1.5 md:text-sm'
      : 'left-1 top-1 px-1.5 py-0.5 text-[10px] tracking-[0.08em] md:left-1.5 md:top-1.5 md:px-2 md:py-1 md:text-xs md:tracking-[0.1em]';

  return (
    <span
      role="img"
      aria-label="Promosyon"
      className={`pointer-events-none absolute z-20 inline-flex -rotate-6 items-center justify-center border-2 border-white bg-[#D00000] font-sans font-extrabold uppercase leading-none text-white shadow-[0_0_0_1px_#D00000,0_6px_14px_rgba(208,0,0,0.28)] ${sizeClass}`}
    >
      PROMOSYON
    </span>
  );
}
