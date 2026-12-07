import Image from 'next/image';

const TRENDYOL_HREF =
  'https://www.trendyol.com/magaza/tek-lezzet-m-332261?channelId=1&sst=0&sk=1';

export default function ProductsTrendyolBand() {
  return (
    <section className="bg-[#FAF8F3] py-8 md:py-10 border-t border-[#E8E2D8]/80">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 text-center sm:text-left">
          <a
            href={TRENDYOL_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 text-sm text-[#242424] hover:text-[#35452E] transition-colors"
          >
            <Image
              src="/trendyol-seeklogo.webp"
              alt="Trendyol"
              width={88}
              height={28}
              className="h-7 w-auto object-contain"
            />
            <span>
              Tek Lezzet ürünlerine Trendyol mağazamızdan da ulaşabilirsiniz.
              <span className="text-[#35452E] font-medium"> Mağazayı görüntüle →</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}