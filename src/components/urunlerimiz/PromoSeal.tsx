export const PROMO_SEAL_PRODUCT_SLUGS = new Set(['urun-besli-enginar', 'dogranmis_enginar']);

export function productHasPromoSeal(product: { slug?: string | null }): boolean {
  const slug = product.slug?.trim();
  return Boolean(slug && PROMO_SEAL_PRODUCT_SLUGS.has(slug));
}

type PromoSealProps = {
  size?: 'card' | 'detail';
};

export default function PromoSeal({ size = 'card' }: PromoSealProps) {
  const sizeClass =
    size === 'detail'
      ? 'right-3 top-3 h-[4.5rem] w-[4.5rem] text-[10px] tracking-[0.08em] md:right-4 md:top-4 md:h-24 md:w-24 md:text-xs md:tracking-[0.12em]'
      : 'right-1.5 top-1.5 h-14 w-14 text-[8px] tracking-[0.04em] md:right-2 md:top-2 md:h-16 md:w-16 md:text-[9px] md:tracking-[0.08em]';

  return (
    <span
      role="img"
      aria-label="Promosyon"
      className={`pointer-events-none absolute z-20 inline-flex -rotate-6 items-center justify-center rounded-full border-2 border-white bg-[#D00000] text-center font-sans font-extrabold uppercase leading-none text-white shadow-[0_0_0_1px_#D00000,0_6px_14px_rgba(208,0,0,0.28)] ${sizeClass}`}
    >
      <span className="flex max-w-[78%] flex-col items-center">
        <span>PROMO</span>
        <span>SYON</span>
      </span>
    </span>
  );
}
