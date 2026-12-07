const BANNER_MOBILE_SRC = '/banner-mobile.webp';
const BANNER_MOBILE_WIDTH = 935;
const BANNER_MOBILE_HEIGHT = 1024;

const ALT =
  'Tek Lezzet — Bahçeden sofranıza, geleneksel kavanoz lezzetleri';

/** Mobil banner — masaüstünde ProductsDesktopHero kullanılır. */
export default function ProductsPremiumBanner() {
  return (
    <section className="bg-[#FAF8F3] pt-1 pb-1 md:hidden">
      <div className="container mx-auto max-w-6xl px-4">
        <picture className="block w-full overflow-hidden rounded-[12px]">
          <img
            src={BANNER_MOBILE_SRC}
            alt={ALT}
            width={BANNER_MOBILE_WIDTH}
            height={BANNER_MOBILE_HEIGHT}
            decoding="async"
            fetchPriority="high"
            className="block h-auto w-full max-w-full"
            sizes="100vw"
          />
        </picture>
        <h1 className="sr-only">Bahçeden Sofranıza — Tek Lezzet Ürünleri</h1>
      </div>
    </section>
  );
}