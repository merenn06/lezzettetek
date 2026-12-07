import Link from 'next/link';
import type { CustomBoxSizeConfig } from '@/types/custom-box';
import JarSilhouetteIcon from '@/components/custom-box/JarSilhouetteIcon';

type HomeCustomBoxTeaserProps = {
  enabled: boolean;
  sizes: CustomBoxSizeConfig[];
};

function JarRow({ count }: { count: number }) {
  return (
    <div className="flex flex-wrap justify-center gap-0.5">
      {Array.from({ length: Math.min(count, 6) }, (_, i) => (
        <JarSilhouetteIcon key={i} filled size="sm" />
      ))}
      {count > 6 ? (
        <span className="self-end text-xs font-semibold text-[#35452E]">+{count - 6}</span>
      ) : null}
    </div>
  );
}

export default function HomeCustomBoxTeaser({ enabled, sizes }: HomeCustomBoxTeaserProps) {
  if (!enabled || sizes.length === 0) return null;

  const displaySizes =
    sizes.length >= 3
      ? sizes.filter((s) => [3, 6, 12].includes(s.capacity)).slice(0, 3)
      : sizes.slice(0, 3);

  return (
    <section aria-labelledby="home-custom-box-heading" className="py-8 md:py-10">
      <div className="rounded-lg bg-[#F7F3E8] px-4 py-6 md:px-8 md:py-8">
        <h2
          id="home-custom-box-heading"
          className="text-center font-playfair text-xl font-semibold text-[#242424] md:text-2xl"
        >
          Kendi Lezzet Kutunu Oluştur
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-center text-sm text-[#242424]/75">
          3, 6 veya 12 kavanozluk kutunuzu seçin; sevdiğiniz ürünlerle doldurun.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {displaySizes.map((size) => (
            <div
              key={size.id}
              className="flex flex-col items-center rounded-lg border border-[#E8E2D8] bg-white px-3 py-4 text-center"
            >
              <JarRow count={size.capacity} />
              <p className="mt-3 text-base font-bold text-[#242424]">{size.capacity} kavanoz</p>
              <p className="mt-1 text-xs font-semibold text-[#35452E]">%{size.discountPercent} kutu indirimi</p>
            </div>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/kendi-kutunu-olustur"
            className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724]"
          >
            Kendi Kutunu Oluştur
          </Link>
        </div>
      </div>
    </section>
  );
}