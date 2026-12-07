'use client';

import Link from 'next/link';
import type { ProductCategory } from '@/types/product';
import type { CategoryFilterId } from '@/lib/products/product-category-filter';

type StoreCategorySidebarProps = {
  categories: ProductCategory[];
  activeCategory: CategoryFilterId;
  customBoxEnabled: boolean;
  onSelectCategory: (id: CategoryFilterId) => void;
};

function NavButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full py-2.5 pr-3 text-left text-base leading-snug transition-colors ${
        active
          ? 'font-bold text-[#35452E]'
          : 'font-medium text-[#242424] hover:text-[#35452E]'
      }`}
    >
      {children}
    </button>
  );
}

export default function StoreCategorySidebar({
  categories,
  activeCategory,
  customBoxEnabled,
  onSelectCategory,
}: StoreCategorySidebarProps) {
  return (
    <aside
      className="hidden lg:block lg:w-[252px] lg:shrink-0 lg:self-start lg:sticky lg:top-[7.75rem] lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:bg-[#F7F3E8] lg:px-5 lg:py-8"
      aria-label="Mağaza kategorileri"
    >
      <p className="text-[15px] font-bold uppercase tracking-[0.12em] text-[#35452E] md:text-base">
        Sizin için
      </p>
      <nav className="mt-2 space-y-0.5 border-b border-[#E8E2D8]/60 pb-5">
        <Link
          href="/kampanyalar"
          className="block py-2.5 text-base font-medium text-[#242424] transition-colors hover:text-[#35452E]"
        >
          Kampanyalar
        </Link>
        {customBoxEnabled && (
          <Link
            href="/kendi-kutunu-olustur"
            className="block border-t border-[#E8E2D8]/40 py-3 text-base font-bold text-[#35452E] underline decoration-[#35452E]/35 underline-offset-[3px] transition-colors hover:text-[#2a3724] hover:decoration-[#35452E]/60"
          >
            Kendi Lezzet Kutunu Oluştur
          </Link>
        )}
      </nav>

      <p className="mt-5 text-[15px] font-bold uppercase tracking-[0.12em] text-[#35452E] md:text-base">
        Kategoriler
      </p>
      <nav className="mt-2 space-y-0.5">
        <NavButton
          active={activeCategory === 'all'}
          onClick={() => onSelectCategory('all')}
        >
          Tüm Ürünler
        </NavButton>
        {categories.map((cat) => (
          <NavButton
            key={cat.id}
            active={activeCategory === cat.slug}
            onClick={() => onSelectCategory(cat.slug)}
          >
            {cat.name}
          </NavButton>
        ))}
      </nav>
    </aside>
  );
}