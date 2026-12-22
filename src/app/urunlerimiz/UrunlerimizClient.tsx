'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { Product, ProductCategory } from '@/types/product';
import { filterRetailStoreProducts } from '@/lib/products/retail-store';
import {
  parseCategoryFilterParam,
  productMatchesCategoryFilter,
  type CategoryFilterId,
} from '@/lib/products/product-category-filter';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';
import RetailProductCard from '@/components/urunlerimiz/RetailProductCard';
import ProductsTrendyolBand from '@/components/urunlerimiz/ProductsTrendyolBand';
import StoreAdvantageStrip from '@/components/urunlerimiz/StoreAdvantageStrip';
import StoreCategorySidebar from '@/components/urunlerimiz/StoreCategorySidebar';
import StoreMobileCategoryRail from '@/components/urunlerimiz/StoreMobileCategoryRail';
import FreeShippingAnnouncementBanner from '@/components/urunlerimiz/FreeShippingAnnouncementBanner';
import JarMixBanner from '@/components/urunlerimiz/JarMixBanner';

type ProductSort = 'default' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

const ADVANTAGE_PACK_SLUGS = [
  'urun-20-taze-enginar',
  'urun-30-taze-enginar',
  'urun-50-taze-enginar',
  'urun-100-taze-enginar',
  'soslu-enginar',
  '9-kavanoz-lezzet-paketi',
] as const;

const ADVANTAGE_PACK_ORDER = new Map<string, number>(
  ADVANTAGE_PACK_SLUGS.map((slug, index) => [slug, index])
);

function isAdvantagePack(product: Product): boolean {
  const slug = product.slug?.trim();
  return Boolean(slug && ADVANTAGE_PACK_ORDER.has(slug));
}

const jarGridClass =
  'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 md:gap-y-12 xl:grid-cols-4';

const advantageGridClass =
  'mt-5 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:mt-6 xl:grid-cols-3 xl:gap-x-5 xl:gap-y-12';

export default function UrunlerimizClient() {
  const { addItem } = useCart();
  const { triggerAnimation } = useFlyToCart();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<ProductSort>('default');
  const [customBoxEnabled, setCustomBoxEnabled] = useState(false);

  const searchQuery = searchParams.get('q') ?? '';

  const categorySlugSet = useMemo(
    () => new Set(categories.map((category) => category.slug)),
    [categories]
  );

  const activeCategory: CategoryFilterId = useMemo(() => {
    const parsed = parseCategoryFilterParam(searchParams.get('kategori'));
    if (parsed === 'all') return 'all';
    return categorySlugSet.has(parsed) ? parsed : 'all';
  }, [searchParams, categorySlugSet]);

  const setQueryState = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const setActiveCategory = useCallback(
    (id: CategoryFilterId) => {
      setQueryState((params) => {
        if (id === 'all') params.delete('kategori');
        else params.set('kategori', id);
      });
    },
    [setQueryState]
  );

  useEffect(() => {
    if (searchParams.get('liste') === 'cok-satan') {
      setQueryState((params) => {
        params.delete('liste');
      });
    }
  }, [searchParams, setQueryState]);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          fetch('/api/categories', { cache: 'no-store' }),
        ]);

        if (!productsRes.ok) throw new Error('Ürünler yüklenemedi');

        const productsData = await productsRes.json();
        const raw = Array.isArray(productsData?.products)
          ? (productsData.products as Product[])
          : [];
        setProducts(filterRetailStoreProducts(raw));

        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          const list = Array.isArray(categoriesData?.categories)
            ? (categoriesData.categories as ProductCategory[])
            : [];
          setCategories(list);
        } else {
          setCategories([]);
        }
      } catch (err) {
        console.error('Ürünleri çekerken hata:', err);
        setError('Ürünleri alırken bir sorun oluştu. Lütfen daha sonra tekrar deneyin.');
      } finally {
        setLoading(false);
      }
    };

    void loadCatalog();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/custom-box/config', { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled && data?.enabled === true) setCustomBoxEnabled(true);
      } catch {
        /* kapalı */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    let list = products.filter((product) =>
      productMatchesCategoryFilter(product, activeCategory)
    );

    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (q) {
      list = list.filter((p) => p.name.toLocaleLowerCase('tr-TR').includes(q));
    }

    if (sort === 'name-asc') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    } else if (sort === 'name-desc') {
      list = [...list].sort((a, b) => b.name.localeCompare(a.name, 'tr'));
    } else if (sort === 'price-asc') {
      list = [...list].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (sort === 'price-desc') {
      list = [...list].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    }

    return list;
  }, [products, activeCategory, searchQuery, sort]);

  const sectionTitle = useMemo(() => {
    if (activeCategory === 'all') return 'Tüm Ürünler';
    const cat = categories.find((c) => c.slug === activeCategory);
    return cat?.name ?? 'Ürünler';
  }, [activeCategory, categories]);

  const formatPrice = useCallback(
    (price: number) =>
      price.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    []
  );

  const handleAddToCart = useCallback(
    (product: Product, e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const buttonRect = e.currentTarget.getBoundingClientRect();
      try {
        triggerAnimation(
          buttonRect.left + buttonRect.width / 2,
          buttonRect.top + buttonRect.height / 2
        );
      } catch {
        /* ignore */
      }

      addItem(product);
    },
    [addItem, triggerAnimation]
  );

  const advantageProducts = useMemo(() => {
    const packs = filteredProducts.filter(isAdvantagePack);
    if (sort !== 'default') return packs;
    return [...packs].sort(
      (a, b) =>
        (ADVANTAGE_PACK_ORDER.get(a.slug?.trim() ?? '') ?? 0) -
        (ADVANTAGE_PACK_ORDER.get(b.slug?.trim() ?? '') ?? 0)
    );
  }, [filteredProducts, sort]);

  const jarProducts = useMemo(
    () => filteredProducts.filter((product) => !isAdvantagePack(product)),
    [filteredProducts]
  );

  const showJarBanner =
    activeCategory !== 'taze-enginar' && searchParams.get('kategori') !== 'taze-enginar';

  useEffect(() => {
    if (loading || advantageProducts.length === 0) return;
    if (window.location.hash !== '#avantajli-paketler') return;
    document.getElementById('avantajli-paketler')?.scrollIntoView({ block: 'start' });
  }, [loading, advantageProducts.length, activeCategory, searchQuery]);

  const renderGrid = (items: Product[]) =>
    items.map((product) => (
      <RetailProductCard
        key={product.id}
        product={product}
        formatPrice={formatPrice}
        onAddToCart={handleAddToCart}
      />
    ));

  return (
    <div className="w-full bg-white text-[#242424]">
      <h1 className="sr-only">Bahçeden Sofranıza — Tek Lezzet Ürünleri</h1>
      <FreeShippingAnnouncementBanner />
      <StoreAdvantageStrip shipLabel="Üyeliksiz kolay sipariş" />

      <div className="mx-auto flex w-full max-w-[1600px] gap-0 lg:gap-10">
        <StoreCategorySidebar
          categories={categories}
          activeCategory={activeCategory}
          customBoxEnabled={customBoxEnabled}
          onSelectCategory={setActiveCategory}
        />

        <main className="min-w-0 flex-1 px-4 py-5 md:px-6 md:py-8 lg:px-8">
          <div className="mb-5 flex flex-col gap-3 md:mb-7 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-playfair text-2xl font-semibold text-[#242424] md:text-3xl">
                {sectionTitle}
              </h2>
              {!loading && !error && (
                <p className="mt-1 text-sm text-[#242424]/65 md:text-base">
                  {filteredProducts.length} ürün
                  {searchQuery.trim() ? ` · “${searchQuery.trim()}” araması` : ''}
                </p>
              )}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ProductSort)}
              className="w-full rounded-lg border border-[#E8E2D8] bg-white px-3 py-2.5 text-base text-[#242424] focus:border-[#35452E] focus:outline-none focus:ring-2 focus:ring-[#35452E]/15 md:w-auto md:min-w-[200px]"
              aria-label="Sıralama"
            >
              <option value="default">Varsayılan sıra</option>
              <option value="name-asc">İsim (A–Z)</option>
              <option value="name-desc">İsim (Z–A)</option>
              <option value="price-asc">Fiyat (artan)</option>
              <option value="price-desc">Fiyat (azalan)</option>
            </select>
          </div>

          <StoreMobileCategoryRail
            categories={categories}
            activeCategory={activeCategory}
            customBoxEnabled={customBoxEnabled}
            onSelectCategory={setActiveCategory}
          />

          {loading && (
            <div className="py-16 text-center text-base text-[#242424]/65">Ürünler yükleniyor…</div>
          )}

          {error && !loading && (
            <div className="py-16 text-center text-base font-medium text-red-700">{error}</div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <div className="py-16 text-center text-base text-[#242424]/65">
              Aramanıza veya seçtiğiniz kategoriye uygun ürün bulunamadı.
            </div>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <>
              {advantageProducts.length > 0 && (
                <section id="avantajli-paketler" className="mt-4 scroll-mt-32 lg:mt-0">
                  <h3 className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl">
                    Aralık Ayı Kampanyalarımız
                  </h3>
                  <div className={advantageGridClass}>{renderGrid(advantageProducts)}</div>
                </section>
              )}

              {advantageProducts.length > 0 && jarProducts.length > 0 && (
                <div className="py-6" role="separator" aria-hidden="true">
                  <div className="h-px w-full bg-[#E8E2D8]" />
                </div>
              )}

              {jarProducts.length > 0 && (
                <section className={advantageProducts.length > 0 ? undefined : 'mt-4 lg:mt-0'}>
                  <h3 className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl">
                    Kavanoz Lezzetlerimiz
                  </h3>
                  {showJarBanner && (
                    <div className="mt-4">
                      <JarMixBanner />
                    </div>
                  )}
                  <div className={`${jarGridClass} ${showJarBanner ? '' : 'mt-5 xl:mt-6'}`}>
                    {renderGrid(jarProducts)}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      <ProductsTrendyolBand />
    </div>
  );
}