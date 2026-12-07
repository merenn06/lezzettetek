'use client';

import {
  CAMPAIGN_995_SECTIONS,
  type Campaign995CategoryId,
} from '@/lib/campaign995/packages';

export type Campaign995FilterId = 'all' | Campaign995CategoryId;

const FILTER_LABELS: Record<Campaign995FilterId, string> = {
  all: 'Tümü',
  reklam: 'Öne Çıkanlar',
  tursu: 'Turşular',
  klasik: 'Sebze Konserveleri',
  ozel: 'Özel Lezzetler',
};

type Campaign995CategoryFilterProps = {
  active: Campaign995FilterId;
  onChange: (id: Campaign995FilterId) => void;
  counts: Partial<Record<Campaign995FilterId, number>>;
};

export default function Campaign995CategoryFilter({
  active,
  onChange,
  counts,
}: Campaign995CategoryFilterProps) {
  const tabs: Campaign995FilterId[] = [
    'all',
    ...CAMPAIGN_995_SECTIONS.map((s) => s.id),
  ];

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1 pt-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:pt-4"
      role="tablist"
      aria-label="Kampanya kategorileri"
    >
      {tabs.map((id) => {
        const selected = active === id;
        const count = counts[id];
        const disabled = id !== 'all' && count === 0;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={disabled}
            onClick={() => onChange(id)}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              selected ? 'bg-[#35452E] text-white' : 'bg-[#F7F3E8] text-[#242424] hover:bg-[#F0E5D5]'
            }`}
          >
            {FILTER_LABELS[id]}
            {typeof count === 'number' && id !== 'all' ? (
              <span className="ml-1.5 tabular-nums opacity-80">({count})</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}