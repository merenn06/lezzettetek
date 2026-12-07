import Image from 'next/image';
import Link from 'next/link';

const BANNER_IMAGE = '/home-premium-banner.webp';

export default function HomePremiumBanner() {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="border-b border-[#E8E2D8] bg-[#F5F0E6]"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-4 px-4 py-5 md:min-h-[380px] md:max-h-[400px] md:grid-cols-[2fr_3fr] md:gap-6 md:px-6 md:py-6 lg:px-8">
        <div className="order-2 min-w-0 text-center md:order-1 md:text-left">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#35452E] md:text-sm">
            2004&apos;ten beri
          </p>
          <h1
            id="home-hero-heading"
            className="mt-2 font-playfair text-[1.65rem] font-semibold leading-tight text-[#242424] md:text-[2rem] lg:text-[2.35rem]"
          >
            Doğadan Gelen
            <span className="block text-[#35452E]">Gerçek Lezzet</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#242424]/75 md:mx-0 md:text-base">
            Kavanozdan sofraya, Tek Lezzet&apos;in seçili ürünlerini güvenle sipariş edin.
          </p>
          <Link
            href="/urunlerimiz"
            className="mt-4 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724] md:mt-5 md:w-auto"
          >
            Alışverişe Başla
          </Link>
        </div>

        <div className="order-1 min-w-0 md:order-2 md:flex md:h-full md:max-h-[368px] md:items-center md:justify-end">
          <Image
            src={BANNER_IMAGE}
            alt="Tek Lezzet kavanoz ürünleri"
            width={1024}
            height={524}
            className="h-auto w-full max-h-[220px] object-contain object-center sm:max-h-[260px] md:max-h-[368px] md:w-full"
            sizes="(max-width: 768px) 100vw, 58vw"
            priority
          />
        </div>
      </div>
    </section>
  );
}