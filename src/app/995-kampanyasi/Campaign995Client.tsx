'use client';

import { useMemo, useState } from 'react';
import { CAMPAIGN_995_PRICE } from '@/lib/campaign995/packages';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import Campaign995PackageCard from './components/Campaign995PackageCard';
import Campaign995CompactStrip from './components/Campaign995CompactStrip';
import Campaign995Conditions from './components/Campaign995Conditions';
import Campaign995CategoryFilter, {
  type Campaign995FilterId,
} from './components/Campaign995CategoryFilter';

const formatCampaignPrice = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Campaign995ClientProps = {
  packages: Campaign995PackageView[];
};

export default function Campaign995Client({ packages }: Campaign995ClientProps) {
  const [activeFilter, setActiveFilter] = useState<Campaign995FilterId>('all');

  const counts = useMemo(() => {
    const c: Partial<Record<Campaign995FilterId, number>> = { all: packages.length };
    for (const pkg of packages) {
      c[pkg.section] = (c[pkg.section] ?? 0) + 1;
    }
    return c;
  }, [packages]);

  const visiblePackages = useMemo(() => {
    if (activeFilter === 'all') return packages;
    return packages.filter((p) => p.section === activeFilter);
  }, [packages, activeFilter]);

  const twoPackTotal = (CAMPAIGN_995_PRICE * 2).toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <div className="w-full overflow-x-hidden bg-white pb-10">
      <section aria-labelledby="campaign-995-title" className="bg-[#35452E] text-white">
        <div className="mx-auto max-w-[1440px] px-4 py-4 md:px-6 md:py-5 lg:px-8">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F7F3E8]/90 md:text-xs">
            TEK LEZZET&apos;E ÖZEL FIRSATLAR
          </p>
          <h1
            id="campaign-995-title"
            className="mt-1.5 text-center font-playfair text-[1.45rem] font-semibold leading-tight tracking-tight md:mt-2 md:text-[2rem] lg:text-[2.15rem]"
          >
            Ne Alırsanız {formatCampaignPrice(CAMPAIGN_995_PRICE)} TL
          </h1>
          <p className="mx-auto mt-1.5 max-w-lg text-center text-xs leading-snug text-white/88 md:mt-2 md:text-sm">
            Sevdiğiniz lezzetleri avantajlı paketlerle keşfedin.
          </p>
          <div className="mx-auto mt-3 max-w-md rounded-lg bg-[#F7F3E8] px-3 py-2.5 text-center text-[#242424] md:mt-3.5 md:px-4">
            <p className="text-sm font-semibold text-[#35452E] md:text-[0.95rem]">
              2 paket seçin, kargo bizden!
            </p>
            <p className="mt-0.5 text-xs text-[#242424]/80 md:text-sm">
              Toplam sadece {twoPackTotal} TL
            </p>
          </div>
        </div>
      </section>

      <Campaign995CompactStrip />

      <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 md:px-6 lg:px-8">
        <Campaign995CategoryFilter
          active={activeFilter}
          onChange={setActiveFilter}
          counts={counts}
        />

        <div
          className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 md:mt-4 md:gap-y-6 lg:grid-cols-4"
          role="list"
        >
          {visiblePackages.map((pkg) => (
            <div key={pkg.id} role="listitem" className="h-full">
              <Campaign995PackageCard pkg={pkg} />
            </div>
          ))}
        </div>

        {visiblePackages.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#242424]/60">
            Bu kategoride şu an listelenen paket yok.
          </p>
        ) : null}

        <Campaign995Conditions />
      </div>
    </div>
  );
}