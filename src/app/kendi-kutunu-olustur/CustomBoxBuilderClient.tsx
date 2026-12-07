'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import type {
  CustomBoxCatalogProduct,
  CustomBoxSizeConfig,
  CustomBoxSizeId,
  StoredCustomBox,
} from '@/types/custom-box';
import CustomBoxSummary, {
  isCustomBoxComplete,
  useCustomBoxPricing,
} from '@/components/custom-box/CustomBoxSummary';
import CustomBoxSizeCards from '@/components/custom-box/CustomBoxSizeCards';
import CustomBoxProductCard from '@/components/custom-box/CustomBoxProductCard';
import CustomBoxMobileCheckoutBar from '@/components/custom-box/CustomBoxMobileCheckoutBar';
import { isCustomBoxProductPurchasable } from '@/lib/custom-box/catalog-db';
import { unitJarPriceForCalculation } from '@/lib/custom-box/catalog-pricing';
import { calculateCustomBoxPricing, countSelectedJars } from '@/lib/custom-box/pricing';
import { getCatalogUnitPriceForCapacity } from '@/lib/custom-box/size-pricing';
import { isFreeShippingEligible } from '@/lib/shipping';
import { useSiteHeaderOffset } from '@/components/urunlerimiz/product-detail/useSiteHeaderOffset';
import { getCustomBoxSizeCartLabel } from '@/lib/custom-box/box-size-marketing';

type CustomBoxBuilderClientProps = {
  editBoxId?: string | null;
};

const productGridClass =
  'grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 md:gap-y-12';

export default function CustomBoxBuilderClient({ editBoxId = null }: CustomBoxBuilderClientProps) {
  const router = useRouter();
  const headerOffset = useSiteHeaderOffset();
  const stickyTop = headerOffset > 0 ? headerOffset + 12 : undefined;

  const { addCustomBox, updateCustomBox, syncFreshAddonsFromBoxes, customBoxes, getTotalPrice } =
    useCart();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [sizes, setSizes] = useState<CustomBoxSizeConfig[]>([]);
  const [jarProducts, setJarProducts] = useState<CustomBoxCatalogProduct[]>([]);
  const [freshProducts, setFreshProducts] = useState<CustomBoxCatalogProduct[]>([]);
  const [sizeId, setSizeId] = useState<CustomBoxSizeId | null>(null);
  const [lines, setLines] = useState<Record<string, number>>({});
  const [addonLines, setAddonLines] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [capacityError, setCapacityError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [hydratedEdit, setHydratedEdit] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const editBox = useMemo(
    () => (editBoxId ? customBoxes.find((b) => b.id === editBoxId) : undefined),
    [customBoxes, editBoxId]
  );

  const isEditMode = Boolean(editBoxId && editBox);

  useEffect(() => {
    void (async () => {
      const [cfgRes, prodRes] = await Promise.all([
        fetch('/api/custom-box/config', { cache: 'no-store' }),
        fetch('/api/custom-box/products', { cache: 'no-store' }),
      ]);
      const cfg = await cfgRes.json();
      const prod = await prodRes.json();
      setPreviewMode(cfg?.previewMode === true);
      setEnabled(cfg?.enabled === true);
      setSizes(Array.isArray(cfg?.sizes) ? cfg.sizes : []);
      const jars = Array.isArray(prod?.jarProducts)
        ? prod.jarProducts
        : Array.isArray(prod?.products)
          ? prod.products
          : [];
      setJarProducts(jars);
      setFreshProducts(
        Array.isArray(prod?.freshArtichokeProducts) ? prod.freshArtichokeProducts : []
      );
      if (cfg?.enabled && cfg.sizes?.[0]?.id) {
        setSizeId(cfg.sizes[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isEditMode || !editBox || hydratedEdit || enabled !== true) return;
    setSizeId(editBox.sizeId);
    setLines(Object.fromEntries(editBox.lines.map((l) => [l.boxProductId, l.quantity])));
    if (editBox.addonLines?.length) {
      setAddonLines(Object.fromEntries(editBox.addonLines.map((l) => [l.boxProductId, l.quantity])));
    }
    setHydratedEdit(true);
  }, [isEditMode, editBox, hydratedEdit, enabled]);

  useEffect(() => {
    if (editBoxId && !editBox && hydratedEdit === false && enabled === true) {
      setSubmitError('Düzenlenecek kutu sepette bulunamadı. Önce sepete ekleyin veya sepetten açın.');
    }
  }, [editBoxId, editBox, enabled, hydratedEdit]);

  const selectedSize = useMemo(
    () => sizes.find((s) => s.id === sizeId) ?? null,
    [sizes, sizeId]
  );

  const displayJarProducts = useMemo(() => {
    if (!selectedSize) return jarProducts;
    const cap = selectedSize.capacity;
    return jarProducts.map((p) => ({
      ...p,
      unitJarPrice: getCatalogUnitPriceForCapacity(p, cap),
    }));
  }, [jarProducts, selectedSize]);

  const unitPrices = useMemo(
    () => Object.fromEntries(displayJarProducts.map((p) => [p.id, p.unitJarPrice])),
    [displayJarProducts]
  );

  const retailUnitPrices = useMemo(
    () => Object.fromEntries(jarProducts.map((p) => [p.id, p.retailPrice])),
    [jarProducts]
  );

  const addonUnitPrices = useMemo(
    () => Object.fromEntries(freshProducts.map((p) => [p.id, p.unitJarPrice])),
    [freshProducts]
  );

  const visibleJarProducts = useMemo(() => {
    if (!selectedSize) return [];
    return displayJarProducts.filter((p) => p.allowedCapacities.includes(selectedSize.capacity));
  }, [displayJarProducts, selectedSize]);

  const filterBySearch = useCallback(
    (list: CustomBoxCatalogProduct[]) => {
      const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
      if (!q) return list;
      return list.filter((p) => p.displayName.toLocaleLowerCase('tr-TR').includes(q));
    },
    [searchQuery]
  );

  const filteredJarProducts = useMemo(
    () => filterBySearch(visibleJarProducts),
    [visibleJarProducts, filterBySearch]
  );

  const filteredFreshProducts = useMemo(
    () => filterBySearch(freshProducts),
    [freshProducts, filterBySearch]
  );

  const inProgressBoxTotal = useMemo(() => {
    if (!selectedSize) return 0;
    const pricingLines = Object.entries(lines)
      .filter(([, qty]) => qty > 0)
      .map(([id, quantity]) => ({
        unitJarPrice: unitJarPriceForCalculation(unitPrices, id),
        retailUnitPrice: retailUnitPrices[id] ?? null,
        quantity,
      }));
    if (pricingLines.length === 0) return 0;
    return calculateCustomBoxPricing(pricingLines).finalPrice;
  }, [selectedSize, lines, unitPrices, retailUnitPrices]);

  const cartSubtotalWithoutInProgress = useMemo(() => {
    let total = getTotalPrice();
    if (isEditMode && editBox) {
      total -= editBox.finalPrice;
    }
    return total;
  }, [getTotalPrice, isEditMode, editBox]);

  const freshAddonSubtotal = useMemo(() => {
    return Object.entries(addonLines).reduce((sum, [id, qty]) => {
      if (qty <= 0) return sum;
      const p = freshProducts.find((x) => x.id === id);
      const unit = p?.retailPrice ?? p?.unitJarPrice ?? 0;
      return sum + unit * qty;
    }, 0);
  }, [addonLines, freshProducts]);

  const shippingEligibleSubtotal = useMemo(
    () => cartSubtotalWithoutInProgress + inProgressBoxTotal + freshAddonSubtotal,
    [cartSubtotalWithoutInProgress, inProgressBoxTotal, freshAddonSubtotal]
  );

  const freeShippingWithCurrentBox = useMemo(() => {
    return (
      !isFreeShippingEligible(cartSubtotalWithoutInProgress) &&
      isFreeShippingEligible(shippingEligibleSubtotal)
    );
  }, [cartSubtotalWithoutInProgress, shippingEligibleSubtotal]);

  const boxPricing = useCustomBoxPricing(selectedSize, lines, unitPrices, retailUnitPrices);

  const hasBuilderSelection = useMemo(() => {
    const jarQty = countSelectedJars(lines);
    const freshQty = Object.values(addonLines).reduce((s, q) => s + (q > 0 ? q : 0), 0);
    return jarQty > 0 || freshQty > 0;
  }, [lines, addonLines]);

  const changeSize = (nextId: CustomBoxSizeId) => {
    const next = sizes.find((s) => s.id === nextId);
    if (!next) return;
    const jarCount = countSelectedJars(lines);
    if (jarCount > next.capacity) {
      setCapacityError(
        `Seçili ${jarCount} kavanoz, ${next.capacity} kavanozluk kutuya sığmıyor. Lütfen adetleri azaltın.`
      );
      return;
    }
    setCapacityError(null);
    setSizeId(nextId);
  };

  const bump = useCallback(
    (productId: string, delta: number) => {
      if (!selectedSize) return;
      const product = displayJarProducts.find((p) => p.id === productId);
      if (delta > 0 && product && !isCustomBoxProductPurchasable(product, selectedSize.capacity)) return;
      setLines((prev) => {
        const current = prev[productId] ?? 0;
        const nextQty = current + delta;
        if (nextQty < 0) return prev;
        const totalWithout = countSelectedJars(prev) - current;
        if (delta > 0 && totalWithout + nextQty > selectedSize.capacity) {
          return prev;
        }
        if (nextQty === 0) {
          const { [productId]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [productId]: nextQty };
      });
    },
    [selectedSize, displayJarProducts]
  );

  const bumpAddon = useCallback((productId: string, delta: number) => {
    const product = freshProducts.find((p) => p.id === productId);
    if (delta > 0 && product && !isCustomBoxProductPurchasable(product)) return;
    setAddonLines((prev) => {
      const current = prev[productId] ?? 0;
      const nextQty = current + delta;
      if (nextQty < 0) return prev;
      if (nextQty === 0) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: nextQty };
    });
  }, [freshProducts]);

  const buildClientBox = (): StoredCustomBox | null => {
    if (!selectedSize || !isCustomBoxComplete(selectedSize, lines)) return null;

    const resolvedLines = Object.entries(lines)
      .filter(([, qty]) => qty > 0)
      .map(([boxProductId, quantity]) => {
        const p = displayJarProducts.find((x) => x.id === boxProductId);
        if (!p) throw new Error('Ürün bulunamadı');
        const unit = getCatalogUnitPriceForCapacity(p, selectedSize.capacity);
        if (unit == null) throw new Error('Kutu fiyatı tanımsız');
        return {
          boxProductId,
          displayName: p.displayName,
          gramaj: p.gramaj,
          imageUrl: p.imageUrl,
          unitJarPrice: unit,
          quantity,
        };
      });

    const resolvedAddons = Object.entries(addonLines)
      .filter(([, qty]) => qty > 0)
      .map(([boxProductId, quantity]) => {
        const p = freshProducts.find((x) => x.id === boxProductId);
        if (!p) throw new Error('Ek ürün bulunamadı');
        return {
          boxProductId,
          sourceProductId: p.sourceProductId,
          displayName: p.displayName,
          gramaj: p.gramaj,
          imageUrl: p.imageUrl,
          unitJarPrice: p.retailPrice ?? p.unitJarPrice ?? 0,
          quantity,
        };
      });

    const pricing = calculateCustomBoxPricing(
      resolvedLines.map((l) => {
        const src = jarProducts.find((x) => x.id === l.boxProductId);
        return {
          unitJarPrice: l.unitJarPrice,
          retailUnitPrice: src?.retailPrice ?? null,
          quantity: l.quantity,
        };
      })
    );

    const boxId =
      isEditMode && editBoxId
        ? editBoxId
        : typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `box_${Date.now()}`;

    return {
      id: boxId,
      sizeId: selectedSize.id,
      capacity: selectedSize.capacity,
      label: getCustomBoxSizeCartLabel(selectedSize.capacity),
      discountPercent: pricing.effectiveDiscountPercent,
      lines: resolvedLines,
      subtotalBeforeDiscount: pricing.compareAtSubtotal,
      discountAmount: pricing.savingsAmount,
      finalPrice: pricing.finalPrice,
      addonLines: resolvedAddons.length > 0 ? resolvedAddons : undefined,
    };
  };

  const handleSubmit = async () => {
    if (previewMode) {
      setSubmitError('Yerel önizleme modunda sepete ekleme kapalıdır; gerçek sipariş oluşturulamaz.');
      return;
    }

    if (!selectedSize || !isCustomBoxComplete(selectedSize, lines)) {
      setSubmitError('Kutuyu doldurmadan kaydedemezsiniz.');
      return;
    }

    const clientBox = buildClientBox();
    if (!clientBox) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/custom-box/validate-build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          box: {
            sizeId: clientBox.sizeId,
            lines: clientBox.lines.map((l) => ({
              boxProductId: l.boxProductId,
              quantity: l.quantity,
            })),
          },
          clientFinalPrice: clientBox.finalPrice,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.box) {
        throw new Error(data.error ?? 'Kutu doğrulanamadı.');
      }

      const server = data.box as {
        sizeId: CustomBoxSizeId;
        capacity: number;
        label: string;
        discountPercent: number;
        subtotalBeforeDiscount: number;
        discountAmount: number;
        finalPrice: number;
        resolvedLines: Array<{
          boxProductId: string;
          displayName: string;
          gramaj: string | null;
          imageUrl: string | null;
          unitJarPrice: number;
          quantity: number;
        }>;
      };

      const stored: StoredCustomBox = {
        id: clientBox.id,
        sizeId: server.sizeId,
        capacity: server.capacity,
        label: server.label,
        discountPercent: server.discountPercent,
        lines: server.resolvedLines.map((l) => ({
          boxProductId: l.boxProductId,
          sourceProductId:
            (l as { sourceProductId?: string | null }).sourceProductId ??
            jarProducts.find((p) => p.id === l.boxProductId)?.sourceProductId ??
            null,
          displayName: l.displayName,
          gramaj: l.gramaj,
          imageUrl: l.imageUrl,
          unitJarPrice: l.unitJarPrice,
          quantity: l.quantity,
        })),
        subtotalBeforeDiscount: server.subtotalBeforeDiscount,
        discountAmount: server.discountAmount,
        finalPrice: server.finalPrice,
        addonLines: clientBox.addonLines,
      };

      const nextBoxes = isEditMode
        ? customBoxes.map((b) => (b.id === stored.id ? stored : b))
        : [...customBoxes, stored];

      if (isEditMode) {
        updateCustomBox(stored);
      } else {
        addCustomBox(stored);
      }
      syncFreshAddonsFromBoxes(nextBoxes, freshProducts);

      router.push('/cart');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Kayıt sırasında hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  if (enabled === null) {
    return <div className="py-16 text-center text-[#242424]/70">Kutu bilgileri yükleniyor…</div>;
  }

  if (!enabled) {
    return (
      <div className="mx-auto max-w-lg rounded-lg bg-[#F7F3E8] p-8 text-center">
        <h1 className="font-playfair text-xl font-semibold text-[#242424]">Kendi Lezzet Kutunu Oluştur</h1>
        <p className="mt-3 text-sm text-[#242424]/80">
          Bu özellik şu anda hazırlanıyor. Çok yakında aktif olacak.
        </p>
        <p className="mt-2 text-xs text-[#242424]/60">
          Yerel önizleme: <code className="text-[11px]">NEXT_PUBLIC_CUSTOM_BOX_LOCAL_PREVIEW=1</code>
        </p>
        <Link
          href="/urunlerimiz"
          className="mt-6 inline-block rounded-lg bg-[#35452E] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Ürünlere Dön
        </Link>
      </div>
    );
  }

  const canAddMore = selectedSize ? countSelectedJars(lines) < selectedSize.capacity : false;
  const jarsRemaining = selectedSize
    ? Math.max(0, selectedSize.capacity - countSelectedJars(lines))
    : 0;
  const boxComplete = isCustomBoxComplete(selectedSize, lines);
  const selectedJars = selectedSize ? countSelectedJars(lines) : 0;

  const submitLabel = (() => {
    if (submitting) return 'Doğrulanıyor…';
    if (!boxComplete && selectedSize) {
      if (jarsRemaining === 1) return '1 kavanoz daha ekleyin';
      return `${jarsRemaining} kavanoz daha ekleyin`;
    }
    return isEditMode ? 'Kutuyu Güncelle' : 'Kutumu Sepete Ekle';
  })();

  const submitDisabled = previewMode || submitting || !boxComplete;

  const summaryExtras = (
    <>
      {previewMode && (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
          Yerel önizleme — canlı katalog salt okunur; sepete ekleme ve sipariş kapalı (kutu sistemi sitede kapalı).
        </p>
      )}
      {submitError && (
        <p className="mt-2 text-xs font-medium text-red-700" role="alert">
          {submitError}
        </p>
      )}
      {capacityError && (
        <p className="mt-2 text-xs font-medium text-amber-800" role="alert">
          {capacityError}
        </p>
      )}
      <button
        type="button"
        disabled={submitDisabled}
        onClick={() => void handleSubmit()}
        className="mt-4 hidden w-full min-h-[48px] rounded-lg bg-[#35452E] py-3 text-base font-semibold text-white transition-colors hover:bg-[#2a3724] disabled:cursor-not-allowed disabled:opacity-45 lg:block"
      >
        {submitLabel}
      </button>
      {isEditMode && (
        <Link href="/cart" className="mt-2 hidden text-center text-xs text-[#35452E] underline lg:block">
          Sepete dön
        </Link>
      )}
    </>
  );

  const summaryBlock = (
    <CustomBoxSummary
      size={selectedSize}
      lines={lines}
      unitPrices={unitPrices}
      retailUnitPrices={retailUnitPrices}
      products={visibleJarProducts}
      addonLines={addonLines}
      addonProducts={freshProducts}
      addonUnitPrices={addonUnitPrices}
      shippingEligibleSubtotal={shippingEligibleSubtotal}
      freeShippingWithCurrentBox={freeShippingWithCurrentBox}
      showShippingProgress={hasBuilderSelection}
    >
      {summaryExtras}
    </CustomBoxSummary>
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#242424] md:mb-6">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 leading-relaxed">
          <li>
            <Link href="/" className="hover:text-[#35452E] transition-colors">
              Ana Sayfa
            </Link>
          </li>
          <li aria-hidden className="text-[#242424]/40">
            /
          </li>
          <li className="font-medium text-[#35452E]" aria-current="page">
            Kendi Lezzet Kutunu Oluştur
          </li>
        </ol>
      </nav>

      <header className="mb-8 md:mb-10">
        <h1 className="font-playfair text-[1.75rem] font-semibold leading-tight text-[#242424] md:text-4xl">
          {isEditMode ? 'Kutunu Düzenle' : 'Ailenizin Lezzet Kutusunu Oluşturun'}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#242424]/85 md:text-lg">
          Sevdiğiniz lezzetleri kendiniz seçin, ailenizin sofrasını zenginleştirin. Kutu büyüdükçe
          avantajınız artsın.
        </p>
        {previewMode && (
          <p className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-medium text-amber-900">
            Önizleme modu
          </p>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="mb-4 text-[15px] font-bold uppercase tracking-[0.12em] text-[#35452E] md:text-base">
              Kutu boyutu
            </h2>
            <CustomBoxSizeCards sizes={sizes} selectedId={sizeId} onSelect={(id) => changeSize(id)} />
          </section>

          <section className="space-y-10">
            <label className="relative block w-full sm:max-w-md">
              <span className="sr-only">Ürün ara</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#242424]/45"
                aria-hidden
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kavanoz veya taze enginar ara…"
                className="w-full rounded-lg border border-[#E8E2D8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#242424] outline-none transition-colors placeholder:text-[#242424]/45 focus:border-[#35452E] focus:ring-1 focus:ring-[#35452E]/30"
              />
            </label>

            <div>
              <h2 className="mb-4 text-[15px] font-bold uppercase tracking-[0.12em] text-[#35452E] md:text-base">
                Kavanoz Lezzetleri
              </h2>
              {filteredJarProducts.length === 0 ? (
                <p className="text-sm text-[#242424]/70">
                  {searchQuery.trim()
                    ? 'Aramanızla eşleşen kavanoz bulunamadı.'
                    : 'Bu kutu boyutu için ürün yok.'}
                </p>
              ) : (
                <ul className={productGridClass}>
                  {filteredJarProducts.map((product) => {
                    const qty = lines[product.id] ?? 0;
                    return (
                      <li key={product.id}>
                        <CustomBoxProductCard
                          product={product}
                          quantity={qty}
                          canAddMore={canAddMore}
                          purchasable={
                            selectedSize
                              ? isCustomBoxProductPurchasable(product, selectedSize.capacity)
                              : false
                          }
                          onDecrease={() => bump(product.id, -1)}
                          onIncrease={() => bump(product.id, 1)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {freshProducts.length > 0 ? (
              <div>
                <h2 className="mb-2 text-[15px] font-bold uppercase tracking-[0.12em] text-[#35452E] md:text-base">
                  Sofranıza Taze Enginar da Ekleyin
                </h2>
                <p className="mb-4 text-sm text-[#242424]/75">
                  Kavanoz kapasitesine dahil değildir; kutu indirimlerinden etkilenmez.
                </p>
                {filteredFreshProducts.length === 0 ? (
                  <p className="text-sm text-[#242424]/70">Aramanızla eşleşen taze enginar paketi yok.</p>
                ) : (
                  <ul className={productGridClass}>
                    {filteredFreshProducts.map((product) => {
                      const qty = addonLines[product.id] ?? 0;
                      return (
                        <li key={product.id}>
                          <CustomBoxProductCard
                            product={product}
                            quantity={qty}
                            canAddMore={false}
                            unlimitedCapacity
                            purchasable={isCustomBoxProductPurchasable(product)}
                            onDecrease={() => bumpAddon(product.id, -1)}
                            onIncrease={() => bumpAddon(product.id, 1)}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : null}
          </section>
        </div>

        <div
          className="hidden min-w-0 lg:block lg:w-[360px] lg:shrink-0 lg:self-start lg:sticky"
          style={stickyTop !== undefined ? { top: stickyTop } : undefined}
        >
          {summaryBlock}
        </div>
      </div>

      <CustomBoxMobileCheckoutBar
        selectedJars={selectedJars}
        capacity={selectedSize?.capacity ?? 0}
        finalPrice={boxPricing.finalPrice}
        pricingPending={boxPricing.pricingPending}
        submitLabel={submitLabel}
        submitDisabled={submitDisabled}
        summaryOpen={mobileSummaryOpen}
        onOpenSummary={() => setMobileSummaryOpen(true)}
        onSubmit={() => void handleSubmit()}
      />

      {mobileSummaryOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Kutu özeti">
          <button
            type="button"
            className="absolute inset-0 bg-[#242424]/40"
            aria-label="Kapat"
            onClick={() => setMobileSummaryOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <CustomBoxSummary
              size={selectedSize}
              lines={lines}
              unitPrices={unitPrices}
              retailUnitPrices={retailUnitPrices}
              products={visibleJarProducts}
      addonLines={addonLines}
      addonProducts={freshProducts}
      addonUnitPrices={addonUnitPrices}
              shippingEligibleSubtotal={shippingEligibleSubtotal}
              freeShippingWithCurrentBox={freeShippingWithCurrentBox}
              showShippingProgress={hasBuilderSelection}
            >
              {previewMode && (
                <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
                  Yerel önizleme — sepete ekleme kapalı.
                </p>
              )}
              {submitError && (
                <p className="mt-2 text-xs font-medium text-red-700" role="alert">
                  {submitError}
                </p>
              )}
              {capacityError && (
                <p className="mt-2 text-xs font-medium text-amber-800" role="alert">
                  {capacityError}
                </p>
              )}
              <button
                type="button"
                disabled={submitDisabled}
                onClick={() => void handleSubmit()}
                className="mt-4 w-full min-h-[48px] rounded-lg bg-[#35452E] py-3 text-base font-semibold text-white disabled:opacity-45"
              >
                {submitLabel}
              </button>
              {isEditMode && (
                <Link href="/cart" className="mt-2 block text-center text-xs text-[#35452E] underline">
                  Sepete dön
                </Link>
              )}
            </CustomBoxSummary>
          </div>
        </div>
      )}
    </>
  );
}