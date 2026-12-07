import Link from 'next/link';

export default function HomeBrandStory() {
  return (
    <section aria-labelledby="home-brand-heading" className="border-t border-[#E8E2D8] py-10 md:py-12">
      <div className="mx-auto max-w-2xl text-center">
        <h2
          id="home-brand-heading"
          className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl"
        >
          2004&apos;ten Bugüne Tek Lezzet
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-[#242424]/80 md:text-base">
          Yıllar içinde enginardan turşuya uzanan ürün yelpazemizi, aynı üretim disiplini ve kalite
          anlayışıyla sürdürüyoruz. Siz de sevdiğiniz lezzetleri güvenle sipariş edin; sorularınız
          için{' '}
          <Link
            href="/iletisim"
            className="font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2"
          >
            bize ulaşın
          </Link>
          .
        </p>
        <Link
          href="/hakkimizda"
          className="mt-4 inline-block text-sm font-semibold text-[#35452E] hover:text-[#2a3724]"
        >
          Hikayemizi okuyun →
        </Link>
      </div>
    </section>
  );
}