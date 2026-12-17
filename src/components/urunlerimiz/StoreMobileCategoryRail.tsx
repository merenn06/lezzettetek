'use client';

import Link from 'next/link';
import type { ProductCategory } from '@/types/product';
import type { CategoryFilterId } from '@/lib/products/product-category-filter';

type StoreMobileCategoryRailProps = {
  categories: ProductCategory[];
  activeCategory: CategoryFilterId;
  customBoxEnabled: boolean;
  onSelectCategory: (id: CategoryFilterId) => void;
};

export default function StoreMobileCategoryRail({
  categories,
  activeCategory,
  customBoxEnabled,
  onSelectCategory,
}: StoreMobileCategoryRailProps) {
  const tabs = [
    {
      key: 'all' as const,
      label: 'Tümü',
      onClick: () => onSelectCategory('all'),
    },
    ...categories.map((c) => ({
      key: c.slug,
      label: c.name,
      onClick: () => onSelectCategory(c.slug),
    })),
  ];

  const isActive = (key: string) => {
    if (key === 'all') return activeCategory === 'all';
    return activeCategory === key;
  };

  return (
    <div className="space-y-2 lg:hidden">
      <div
        className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="Kategoriler"
      >
        {tabs.map((tab) => {
          const selected = isActive(tab.key);
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={tab.onClick}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                selected ? 'bg-[#35452E] text-white' : 'bg-[#F7F3E8] text-[#242424]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <Link
        href="/hakkimizda#belgeler-ve-referanslar"
        className="flex min-h-[44px] items-center gap-2 border-t border-[#E8E2D8] pt-2.5 text-sm font-medium text-[#242424] transition-colors hover:text-[#35452E]"
      >
        <svg
          className="h-4 w-4 shrink-0 text-[#35452E]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.5l6.5 2.4v5.4c0 4.2-2.7 7.3-6.5 8.7-3.8-1.4-6.5-4.5-6.5-8.7V5.9L12 3.5z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.1l2 2 4-4.2" />
        </svg>
        <span className="min-w-0 flex-1">Belgeler ve Referanslar</span>
        <svg
          className="h-4 w-4 shrink-0 text-[#35452E]/70"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
        </svg>
      </Link>
      {customBoxEnabled && (
        <Link
          href="/kendi-kutunu-olustur"
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#35452E]/25 bg-[#F7F3E8] px-4 py-2.5 text-center text-sm font-semibold text-[#35452E] transition-colors hover:bg-[#F0E5D5]"
        >
          Kendi Lezzet Kutunu Oluştur
        </Link>
      )}
    </div>
  );
}