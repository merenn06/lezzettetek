import { Gift, Truck } from 'lucide-react';

const ADVANTAGES = [
  "2004'TEN BERİ",
  'ONLINE ÖDEMEYE ÖZEL %3 İNDİRİM!',
  'ÜYELİKSİZ KOLAY SİPARİŞ',
  'KAPIDA ÖDEME SEÇENEĞİ',
] as const;

/** Şerit yarısı kadar kayar; her yarı en geniş mobil/tablet ekranı doldurmalı, bu yüzden iki yarıda ikişer kopya var. */
const MARQUEE_COPIES = [0, 1, 2, 3] as const;

function AdvantageLabel({ label }: { label: string }) {
  return (
    <>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-black" aria-hidden />
      {label}
    </>
  );
}

/** /urunlerimiz üst kampanya alanı: bordo ana mesaj, krem hediye bandı, avantaj bandı. */
export default function TopCampaignArea() {
  return (
    <section aria-label="Kampanyalar ve avantajlar" className="w-full">
      <div className="bg-[#6E1423] px-3 py-2 text-center text-white md:py-3">
        <p className="text-[clamp(0.95rem,4.7vw,1.25rem)] font-black leading-tight tracking-wide md:text-3xl">
          TOPTAN FİYATINA PERAKENDE SATIŞ
        </p>
        <p className="mt-0.5 flex items-center justify-center gap-2 text-[15px] font-black leading-snug md:mt-1 md:text-xl">
          <Truck className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={2.25} aria-hidden />
          <span>3.000 TL VE ÜZERİ KARGO ÜCRETSİZ!</span>
        </p>
      </div>

      <div className="bg-[#F7F3E8] px-3 py-1.5 text-center text-[#6FA84F] md:py-2">
        <p className="flex items-center justify-center gap-1.5 text-[clamp(0.95rem,4.6vw,1.15rem)] font-black leading-snug md:gap-2 md:text-[22px]">
          <Gift className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={2.5} aria-hidden />
          <span>5.000 TL VE ÜZERİ ALIŞVERİŞLERDE 2 ÜRÜN HEDİYE!</span>
        </p>
        <p className="text-balance text-[15px] font-black leading-snug md:text-lg">
          HEDİYE ÜRÜNLERİ: KORNİŞON TURŞUSU VE MARİNE EDİLMİŞ SARIMSAK
        </p>
      </div>

      <div className="border-b border-[#E8E2D8]/50 bg-white text-[17px] font-black text-black lg:text-[17px] xl:text-lg">
        <ul className="hidden items-center justify-center gap-x-5 whitespace-nowrap px-4 py-2 lg:flex xl:gap-x-12">
          {ADVANTAGES.map((label) => (
            <li key={label} className="flex items-center gap-2">
              <AdvantageLabel label={label} />
            </li>
          ))}
        </ul>

        <div className="advantage-marquee overflow-hidden py-1.5 lg:hidden">
          <div className="advantage-marquee-track flex w-max">
            {MARQUEE_COPIES.map((copy) => (
              <ul key={copy} className="flex shrink-0" aria-hidden={copy > 0 || undefined}>
                {ADVANTAGES.map((label) => (
                  // Aralık `gap` yerine öğenin kendisinde: kopyalar eşit genişlikte kalır, döngü başa sararken sıçramaz.
                  <li key={label} className="flex shrink-0 items-center gap-2 whitespace-nowrap pr-7">
                    <AdvantageLabel label={label} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
