'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ProductDescriptionSection } from '@/lib/products/parse-product-description-sections';
import { formatProductContentReact } from '@/lib/formatProductContentReact';

type ProductDetailInfoAccordionProps = {
  sections: ProductDescriptionSection[];
  extraContent?: string | null;
  /** Satır sonlarını ve boş satırları olduğu gibi gösterir. */
  preserveLineBreaks?: boolean;
};

function AccordionItem({
  id,
  title,
  richSource,
  defaultOpen,
  preserveLineBreaks,
}: Pick<ProductDescriptionSection, 'id' | 'title' | 'richSource'> & {
  defaultOpen?: boolean;
  preserveLineBreaks?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);

  return (
    <div className="border-b border-[#E8E2D8]/70">
      <h3>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-base font-semibold text-[#242424] transition-colors hover:text-[#35452E] md:py-3"
        >
          {title}
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-[#35452E] transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
      </h3>
      {open && (
        <div
          id={`${id}-panel`}
          role="region"
          aria-labelledby={`${id}-trigger`}
          className={`pb-2.5 text-[15px] leading-snug text-[#242424]/90 md:pb-3 ${
            preserveLineBreaks ? 'whitespace-pre-line' : '[&_br+br]:hidden'
          }`}
        >
          {preserveLineBreaks ? richSource : formatProductContentReact(richSource)}
        </div>
      )}
    </div>
  );
}

export default function ProductDetailInfoAccordion({
  sections,
  extraContent,
  preserveLineBreaks = false,
}: ProductDetailInfoAccordionProps) {
  const hasSections = sections.length > 0;
  const extra = extraContent?.trim();

  if (!hasSections && !extra) return null;

  return (
    <section
      className="mt-8 border-t border-[#E8E2D8]/60 pt-6 md:mt-10 md:pt-7"
      aria-label="Ürün açıklamaları"
    >
      <h2 className="font-playfair text-2xl font-semibold text-[#242424] md:text-[1.75rem]">
        Ürün Açıklamaları
      </h2>
      <div className="mt-2 md:mt-3">
        {sections.map((section, index) => (
          <AccordionItem
            key={section.id}
            id={section.id}
            title={section.title}
            richSource={section.richSource}
            defaultOpen={index === 0}
            preserveLineBreaks={preserveLineBreaks}
          />
        ))}
        {extra && (
          <div className="border-b border-[#E8E2D8]/70 py-2.5 md:py-3">
            <div className="text-[15px] leading-snug text-[#242424]/90">{formatProductContentReact(extra)}</div>
          </div>
        )}
      </div>
    </section>
  );
}