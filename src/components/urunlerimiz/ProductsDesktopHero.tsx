import Image from 'next/image';

const HERO_IMAGE_SRC = '/urunlerimiz-hero-products.webp';
const HERO_IMAGE_WIDTH = 620;
const HERO_IMAGE_HEIGHT = 341;

export default function ProductsDesktopHero() {
  return (
    <section className="hidden md:block bg-[#F5F0E6] border-b border-[#E8E2D8]/60">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="flex h-[240px] max-h-[240px] items-center gap-4 lg:gap-8">
          <div className="min-w-0 flex-1 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#35452E]">
              2004&apos;ten beri
            </p>
            <h1 className="mt-2 font-serif text-3xl leading-tight text-[#242424] lg:text-[2.125rem]">
              Bahçeden Sofranıza
            </h1>
            <p className="mt-2 max-w-md text-sm text-[#242424]/80 lg:text-base">
              Geleneksel lezzetler, özenli üretim.
            </p>
          </div>
          <div className="relative h-full w-[min(46%,400px)] shrink-0 overflow-hidden">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#F5F0E6] via-[#F5F0E6]/80 to-transparent sm:w-28"
              aria-hidden
            />
            <Image
              src={HERO_IMAGE_SRC}
              alt=""
              width={HERO_IMAGE_WIDTH}
              height={HERO_IMAGE_HEIGHT}
              priority
              className="h-full w-full object-contain object-right"
              sizes="(max-width: 1152px) 400px, 420px"
              aria-hidden
            />
          </div>
        </div>
      </div>
    </section>
  );
}