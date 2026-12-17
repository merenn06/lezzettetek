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

function DocumentsReferencesLink({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/hakkimizda#belgeler-ve-referanslar"
      className={`flex items-center gap-2 border-t border-[#E8E2D8]/80 py-3 text-base font-medium leading-snug text-[#242424] transition-colors hover:text-[#35452E] ${className}`}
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
  );
}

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
          href="/urunlerimiz#avantajli-paketler"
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
        <DocumentsReferencesLink className="mt-2" />
      </nav>
    </aside>
  );
}