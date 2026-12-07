'use client';

import Link from 'next/link';
import { Flame } from 'lucide-react';
import { CAMPAIGN_995_PRICE } from '@/lib/campaign995/packages';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import Campaign995PackageCard from '@/app/995-kampanyasi/components/Campaign995PackageCard';

type HomeCampaignShowcaseProps = {
  packages: Campaign995PackageView[];
};

export default function HomeCampaignShowcase({ packages }: HomeCampaignShowcaseProps) {
  if (packages.length === 0) return null;

  const priceLabel = CAMPAIGN_995_PRICE.toLocaleString('tr-TR');

  return (
    <section aria-labelledby="home-campaign-heading" className="py-8 md:py-10">
      <div className="overflow-hidden rounded-lg bg-[#35452E] px-4 py-4 text-white md:px-6 md:py-5">
        <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
          <Flame className="h-6 w-6 shrink-0 text-[#B59A62]" strokeWidth={1.75} aria-hidden />
          <h2
            id="home-campaign-heading"
            className="font-playfair text-lg font-semibold md:text-xl"
          >
            Ne Alırsanız {priceLabel} TL
          </h2>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:mt-5 md:grid-cols-4 md:gap-4">
        {packages.map((pkg) => (
          <Campaign995PackageCard key={pkg.id} pkg={pkg} />
        ))}
      </div>

      <div className="mt-5 text-center md:mt-6">
        <Link
          href="/995-kampanyasi"
          className="inline-flex min-h-[44px] items-center justify-center text-sm font-semibold text-[#35452E] underline decoration-[#35452E]/35 underline-offset-2 hover:text-[#2a3724]"
        >
          Tüm Kampanyaları Gör
        </Link>
      </div>
    </section>
  );
}