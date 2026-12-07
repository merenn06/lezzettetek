import Image from 'next/image';
import { RETAIL_PARTNERS } from '@/data/retail-partners';

function PartnerLogo({
  partner,
  boxClassName,
  imageClassName,
}: {
  partner: (typeof RETAIL_PARTNERS)[number];
  boxClassName: string;
  imageClassName: string;
}) {
  return (
    <div className={boxClassName}>
      <Image
        src={partner.src}
        alt={partner.name}
        width={112}
        height={56}
        className={imageClassName}
        sizes="112px"
      />
    </div>
  );
}

type RetailPartnersStripProps = {
  title?: string;
};

/** Anlaşmalı market logoları — mobilde kaydırılabilir, masaüstünde tam şerit. */
export default function RetailPartnersStrip({
  title = "Türkiye'nin Seçkin Marketlerinde de Varız",
}: RetailPartnersStripProps) {
  return (
    <section className="py-4 md:py-6">
      <div className="w-full">
        <h2 className="mb-3 text-center font-playfair text-sm font-semibold text-[#242424] md:text-base">
          {title}
        </h2>

        <div
          className="flex items-center gap-5 overflow-x-auto py-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:hidden"
          aria-label="Anlaşmalı market logoları"
        >
          {RETAIL_PARTNERS.map((partner) => (
            <PartnerLogo
              key={partner.src}
              partner={partner}
              boxClassName="relative flex h-11 w-[84px] shrink-0 items-center justify-center"
              imageClassName="max-h-9 max-w-[80px] h-auto w-auto object-contain object-center"
            />
          ))}
        </div>

        <div
          className="hidden flex-wrap items-center justify-center gap-x-6 gap-y-3 md:flex"
          aria-label="Anlaşmalı market logoları"
        >
          {RETAIL_PARTNERS.map((partner) => (
            <PartnerLogo
              key={partner.src}
              partner={partner}
              boxClassName="flex h-12 w-[92px] items-center justify-center"
              imageClassName="max-h-10 max-w-[92px] h-auto w-auto object-contain object-center"
            />
          ))}
        </div>
      </div>
    </section>
  );
}