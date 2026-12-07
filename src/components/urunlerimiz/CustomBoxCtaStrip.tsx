import Link from 'next/link';
import { Gift } from 'lucide-react';

/** Kompakt CTA — banner değil, grid öncesi tek satır. */
export default function CustomBoxCtaStrip() {
  return (
    <section className="border-b border-[#E8E2D8]/70 bg-[#FAFAF8]">
      <div className="container mx-auto max-w-6xl px-4 py-2.5 md:py-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <Gift
              className="mt-0.5 h-5 w-5 shrink-0 text-[#35452E]"
              strokeWidth={1.75}
              aria-hidden
            />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#242424] md:text-base">
                Kendi Lezzet Kutunu Oluştur
              </h2>
              <p className="text-xs text-[#242424]/75 md:text-sm">
                Sevdiğiniz lezzetleri seçin, kutunuzu avantajlı fiyatlarla doldurun.
              </p>
            </div>
          </div>
          <Link
            href="/kendi-kutunu-olustur"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#35452E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a3724]"
          >
            Kutumu Oluştur
          </Link>
        </div>
      </div>
    </section>
  );
}