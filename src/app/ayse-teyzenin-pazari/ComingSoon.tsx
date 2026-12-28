import Link from 'next/link';
import WickerBasket from '@/components/manav/WickerBasket';
import { buildWhatsappUrl } from '@/lib/whatsapp/build-whatsapp-url';

const NOTIFY_MESSAGE = "Merhaba, Ayşe Teyze'nin Pazarı açılınca haber almak istiyorum.";

/** Süs amaçlı sepetler; slug yalnızca sepetteki şekil dizilişini seçer. */
const BASKETS = [
  { slug: 'limon', color: '#E9C23F', className: 'w-20 md:w-28' },
  { slug: 'nar', color: '#A3242A', className: 'w-28 md:w-40' },
  { slug: 'salatalik', color: '#5E8C3A', className: 'w-20 md:w-28' },
];

export default function ComingSoon() {
  return (
    <section className="bg-[#F7F3E8] px-4 py-14 text-[#242424] md:px-6 md:py-24">
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <div className="flex items-end justify-center gap-3 md:gap-5" aria-hidden>
          {BASKETS.map((basket) => (
            <div key={basket.slug} className={basket.className}>
              <WickerBasket slug={basket.slug} color={basket.color} />
            </div>
          ))}
        </div>
        <h1 className="mt-8 font-playfair text-3xl font-bold leading-tight text-[#35452E] md:mt-10 md:text-5xl">
          Ayşe Teyze&apos;nin Pazarı –{' '}
          <span className="whitespace-nowrap">Çok Yakında!</span>
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed md:text-lg">
          Ayşe Teyze&apos;nin tezgâhından mevsim meyve ve sebzeleri çok yakında kapınızda. Açılışı
          ilk duyanlardan olmak için bize WhatsApp&apos;tan yazın.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <a
            href={buildWhatsappUrl(NOTIFY_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
          >
            Açılışta Haber Ver
          </a>
          <Link
            href="/urunlerimiz"
            className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-[#35452E] bg-white px-6 text-base font-semibold text-[#35452E] transition-colors hover:bg-[#F0E5D5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
          >
            Şimdilik Enginarlarımıza Göz Atın
          </Link>
        </div>
      </div>
    </section>
  );
}
