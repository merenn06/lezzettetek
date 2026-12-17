"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  ChefHat,
  Globe2,
  Hotel,
  Leaf,
  ShoppingBag,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import RetailPartnersStrip from "@/components/urunlerimiz/RetailPartnersStrip";
import RetailProductCard from "@/components/urunlerimiz/RetailProductCard";
import type { Product } from "@/types/product";
import {
  WHOLESALE_CATEGORY_FILTERS,
  productMatchesWholesaleCategory,
  type WholesaleCategoryFilterId,
} from "@/lib/wholesale/category-filter";
import { mergeWholesaleWithRetailImages } from "@/lib/wholesale/retail-image-slug-map";
import { filterRetailStoreProducts } from "@/lib/products/retail-store";
import { TOPTAN_SATIS_PAGE_ROOT_ID } from "@/components/analytics/WholesalePhoneConversionTracker";
import WhatsAppSupportLink from "@/components/whatsapp/WhatsAppSupportLink";
import { WHATSAPP_WHOLESALE_QUOTE_MESSAGE } from "@/lib/whatsapp/constants";

const STAND_SLIDES = [
  {
    src: "/stantttt/e9f3a51f-3f05-4093-bd31-db39a8739bb6.webp",
    alt: "Tek Lezzet ürünlerinin market standı üzerinde sergilenmesi",
  },
  {
    src: "/stantttt/WhatsApp Image 2026-02-24 at 12.58.21.webp",
    alt: "Tek Lezzet kavanoz ürünlerinin raf yerleşimi örneği",
  },
  {
    src: "/stantttt/WhatsApp Image 2026-02-24 at 13.02.48.webp",
    alt: "Tek Lezzet kavanoz ürünlerinin raf yerleşimi örneği",
  },
  {
    src: "/stantyuvarlakcar.webp",
    alt: "Tek Lezzet ürünlerinin Carrefour yuvarlak standında sergilenmesi",
  },
  {
    src: "/toptan-saha/manav-yuvarlak-stant.jpg",
    alt: "Tek Lezzet kavanozlarının manav reyonu yanındaki stantta sergilenmesi",
  },
  {
    src: "/toptan-saha/cift-yuvarlak-stant.jpg",
    alt: "Tek Lezzet kavanozlarının yan yana iki stantta sergilenmesi",
  },
  {
    src: "/toptan-saha/raf-ve-yuvarlak-stant.jpg",
    alt: "Tek Lezzet kavanozlarının market rafı ve stantta sergilenmesi",
  },
  {
    src: "/toptan-saha/ada-reyon.jpg",
    alt: "Tek Lezzet kavanozlarının market adasında sergilenmesi",
  },
  {
    src: "/toptan-saha/ahsap-raf.jpg",
    alt: "Tek Lezzet kavanozlarının ahşap markette sergilenmesi",
  },
  {
    src: "/toptan-saha/manav-arka-raf.jpg",
    alt: "Tek Lezzet kavanozlarının manav reyonu arkasındaki rafta sergilenmesi",
  },
] as const;

const HERO_IMAGE = "/home-premium-banner.webp";

const SECTORS = [
  { label: "Zincir ve Yerel Marketler", icon: Store },
  { label: "Restoranlar", icon: ChefHat },
  { label: "Oteller", icon: Hotel },
  { label: "Şarküteriler", icon: ShoppingBag },
  { label: "Manavlar", icon: Leaf },
  { label: "Yemekhaneler ve Catering", icon: UtensilsCrossed },
  { label: "Meyve ve Sebze Halleri", icon: Building2 },
  { label: "Yurt Dışı İhracat", icon: Globe2 },
] as const;

const productGridClass =
  "grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 md:gap-y-12 xl:grid-cols-4";

export default function ToptanSatisClient() {
  const [isOpen, setIsOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [displayProducts, setDisplayProducts] = useState<Product[]>([]);
  const [wholesaleLoading, setWholesaleLoading] = useState<boolean>(true);
  const [wholesaleError, setWholesaleError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<WholesaleCategoryFilterId>("all");

  const closeModal = () => setIsOpen(false);
  const openQuoteModal = () => setIsOpen(true);

  useEffect(() => {
    if (!isOpen) return;

    lastFocusedRef.current = document.activeElement as HTMLElement | null;

    const focusable = getFocusableElements(modalRef.current);
    if (focusable.length > 0) {
      focusable[0].focus();
    } else {
      modalRef.current?.focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key !== "Tab") return;

      const elements = getFocusableElements(modalRef.current);
      if (elements.length === 0) {
        event.preventDefault();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      const isShift = event.shiftKey;

      if (isShift && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!isShift && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      lastFocusedRef.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLightboxIndex(null);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % STAND_SLIDES.length
        );
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setLightboxIndex((prev) =>
          prev === null ? null : (prev === 0 ? STAND_SLIDES.length - 1 : prev - 1)
        );
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex]);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const [wholesaleRes, retailRes] = await Promise.all([
          fetch("/api/wholesale-products", { cache: "no-store" }),
          fetch("/api/products", { cache: "no-store" }),
        ]);

        if (!wholesaleRes.ok) throw new Error("Ürünler yüklenemedi");

        const wholesaleData = await wholesaleRes.json();
        const rawProducts: unknown[] = Array.isArray(wholesaleData?.products)
          ? wholesaleData.products
          : [];

        const mappedWholesale: Product[] = rawProducts.map((item) => {
          const row = item as Record<string, unknown>;
          const name = String(row.name ?? "");
          const description = String(row.description ?? "");
          const image_url = String(row.image_url ?? "");
          const total_weight =
            typeof row.total_weight === "string" && row.total_weight.trim()
              ? row.total_weight.trim()
              : null;

          return {
            id: row.id as string,
            name,
            slug: String(row.slug ?? ""),
            price: Number(row.price) || 0,
            compare_at_price: null,
            stock: 999999,
            description,
            image_url,
            image_url_2: null,
            unit_price_text: total_weight,
            content: null,
            origin: null,
            created_at: row.created_at as string,
            updated_at: row.updated_at as string,
            is_wholesale: true,
          };
        });

        let retailProducts: Product[] = [];
        if (retailRes.ok) {
          const retailData = await retailRes.json();
          const rawRetail = Array.isArray(retailData?.products)
            ? (retailData.products as Product[])
            : [];
          retailProducts = filterRetailStoreProducts(rawRetail);
        }

        const { products, unmatchedSlugs, missingRetailSlugs } = mergeWholesaleWithRetailImages(
          mappedWholesale,
          retailProducts
        );

        if (unmatchedSlugs.length > 0 || missingRetailSlugs.length > 0) {
          console.info("[toptan-satis] Görsel eşleştirme:", {
            unmatchedSlugs,
            missingRetailSlugs,
          });
        }

        setDisplayProducts(products);
      } catch (error) {
        console.error("Toptan ürünleri çekerken hata:", error);
        setWholesaleError(
          "Toptan ürünler yüklenirken bir sorun oluştu. Lütfen daha sonra tekrar deneyin."
        );
      } finally {
        setWholesaleLoading(false);
      }
    };

    void loadCatalog();
  }, []);

  const filteredProducts = useMemo(() => {
    let list = displayProducts.filter((product) =>
      productMatchesWholesaleCategory(product, activeCategory)
    );

    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (q) {
      list = list.filter((p) => p.name.toLocaleLowerCase("tr-TR").includes(q));
    }

    return list;
  }, [displayProducts, activeCategory, searchQuery]);

  const featuredStands = useMemo(
    () => STAND_SLIDES.map((slide, index) => ({ slide, index })),
    []
  );

  return (
    <main id={TOPTAN_SATIS_PAGE_ROOT_ID} className="bg-white text-[#242424]">
      {/* Hero */}
      <section
        aria-labelledby="toptan-hero-heading"
        className="border-b border-[#E8E2D8] bg-[#F5F0E6]"
      >
        <div className="mx-auto grid max-w-[1440px] items-center gap-4 px-4 py-5 md:min-h-[340px] md:max-h-[380px] md:grid-cols-[2fr_3fr] md:gap-6 md:px-6 md:py-6 lg:px-8">
          <div className="order-2 min-w-0 text-center md:order-1 md:text-left">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#35452E] md:text-sm">
              2004&apos;tan beri kurumsal tedarik
            </p>
            <h1
              id="toptan-hero-heading"
              className="mt-2 font-playfair text-[1.65rem] font-semibold leading-tight text-[#242424] md:text-[2rem] lg:text-[2.2rem]"
            >
              İşletmenize Değer Katan Lezzetler
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#242424]/75 md:mx-0 md:text-base">
              Marketler, restoranlar, oteller ve profesyonel mutfaklar için özenle hazırlanan
              ürünlerimizle işletmenize özel toptan tedarik çözümleri sunuyoruz.
            </p>
            <div className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-center md:justify-start md:gap-3">
              <button
                type="button"
                onClick={openQuoteModal}
                className="inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724] sm:w-auto"
              >
                Toptan Teklif Al
              </button>
              <a
                href="#toptan-katalog"
                className="inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg border border-[#35452E]/30 bg-white px-6 text-base font-semibold text-[#35452E] transition-colors hover:bg-[#F7F3E8] sm:w-auto"
              >
                Ürünleri İncele
              </a>
            </div>
          </div>

          <div className="order-1 min-w-0 md:order-2 md:flex md:h-full md:max-h-[340px] md:items-center md:justify-end">
            <Image
              src={HERO_IMAGE}
              alt="Tek Lezzet toptan kavanoz ürünleri"
              width={1024}
              height={524}
              className="h-auto w-full max-h-[220px] object-contain object-center sm:max-h-[260px] md:max-h-[340px] md:w-full"
              sizes="(max-width: 768px) 100vw, 58vw"
              priority
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 md:px-6 lg:px-8">
        <RetailPartnersStrip title="Lezzetlerimizi Tercih Eden İş Ortaklarımız" />

        {/* Market rafları — öne çıkan 3 görsel */}
        <section className="py-5 md:py-6" aria-labelledby="toptan-stands-heading">
          <h2
            id="toptan-stands-heading"
            className="text-center font-playfair text-lg font-semibold text-[#242424] md:text-xl"
          >
            Türkiye&apos;nin Seçkin Marketlerinde Tek Lezzet
          </h2>

          <div className="mt-3 hidden gap-3 md:grid md:grid-cols-3">
            {featuredStands.map(({ slide, index }) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="relative h-[250px] overflow-hidden rounded-lg bg-[#F7F3E8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] lg:h-[270px]"
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  className="object-cover"
                  sizes="33vw"
                />
              </button>
            ))}
          </div>

          <div
            className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:hidden"
            aria-label="Öne çıkan market standı fotoğrafları"
          >
            {featuredStands.map(({ slide, index }) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="relative h-[220px] w-[78vw] max-w-[300px] shrink-0 overflow-hidden rounded-lg bg-[#F7F3E8]"
              >
                <Image src={slide.src} alt={slide.alt} fill className="object-cover" sizes="78vw" />
              </button>
            ))}
          </div>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className="text-sm font-semibold text-[#35452E] underline-offset-2 hover:underline"
            >
              Tüm Saha Uygulamalarımızı Görüntüle
            </button>
          </div>
        </section>
      </div>

      {/* Catalog — tam genişlik beyaz */}
      <section
        id="toptan-katalog"
        className="scroll-mt-24 bg-white py-8 md:py-10"
        aria-labelledby="toptan-catalog-heading"
      >
        <div className="mx-auto max-w-[1440px] px-4 md:px-6 lg:px-8">
          <h2
            id="toptan-catalog-heading"
            className="text-center font-playfair text-xl font-semibold text-[#242424] md:text-left md:text-2xl"
          >
            Toptan Ürün Kataloğumuz
          </h2>
          <p className="mt-2 text-center text-sm text-[#242424]/75 md:text-left md:text-base">
            İşletmenizin ihtiyaçlarına uygun ürünlerimizi keşfedin.
          </p>

          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="sr-only">Ürün ara</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ürün ara..."
                className="w-full rounded-lg border border-[#E8E2D8] bg-white px-4 py-3 text-sm text-[#242424] placeholder:text-[#242424]/45 focus:border-[#35452E]/40 focus:outline-none focus:ring-2 focus:ring-[#35452E]/15"
              />
            </label>

            <div
              className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              role="tablist"
              aria-label="Toptan ürün kategorileri"
            >
              {WHOLESALE_CATEGORY_FILTERS.map((tab) => {
                const selected = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                      selected ? "bg-[#35452E] text-white" : "bg-[#F7F3E8] text-[#242424]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {wholesaleLoading && (
            <p className="py-10 text-center text-sm text-[#242424]/65">Toptan ürünler yükleniyor…</p>
          )}

          {wholesaleError && !wholesaleLoading && (
            <p className="py-10 text-center text-sm font-medium text-red-700">{wholesaleError}</p>
          )}

          {!wholesaleLoading && !wholesaleError && filteredProducts.length === 0 && (
            <p className="py-10 text-center text-sm text-[#242424]/65">
              {displayProducts.length === 0
                ? "Şu anda listelenecek toptan ürün bulunamadı."
                : "Arama veya kategori filtresine uygun ürün bulunamadı."}
            </p>
          )}

          {!wholesaleLoading && !wholesaleError && filteredProducts.length > 0 && (
            <div className={`mt-8 ${productGridClass}`}>
              {filteredProducts.map((product) => (
                <RetailProductCard
                  key={product.id}
                  variant="wholesale"
                  product={product}
                  onWholesaleQuote={openQuoteModal}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 md:px-6 lg:px-8">
        {/* Sectors */}
        <section className="py-6 md:py-8" aria-labelledby="toptan-sectors-heading">
          <h2
            id="toptan-sectors-heading"
            className="text-center font-playfair text-lg font-semibold text-[#242424] md:text-xl"
          >
            Kimlere Hizmet Veriyoruz?
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:flex-wrap lg:justify-center lg:gap-x-5 lg:gap-y-3">
            {SECTORS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-lg bg-[#F7F3E8] px-3 py-2.5 text-left text-xs font-medium text-[#242424] sm:text-sm lg:shrink-0 lg:bg-transparent lg:px-0 lg:py-0"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#35452E]" strokeWidth={1.75} aria-hidden />
                <span className="leading-snug">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Conditions */}
        <section
          className="border-t border-[#E8E2D8] bg-[#F7F3E8] py-6 md:py-7 md:bg-transparent"
          aria-labelledby="toptan-conditions-heading"
        >
          <div className="md:rounded-lg md:bg-[#F7F3E8] md:px-5 md:py-5">
            <h2
              id="toptan-conditions-heading"
              className="font-playfair text-base font-semibold text-[#242424] md:text-lg"
            >
              Toptan Satış Koşulları
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#242424]/80">
              <li>3&apos;lü koli bazlı fiyatlandırma uygulanmaktadır.</li>
              <li>Tüm ürünlerimiz adres teslim olarak sevk edilmektedir.</li>
              <li>İstanbul bölgesi için özel fiyatlandırma sunulmaktadır.</li>
              <li>Ürünlerimize +%1 KDV uygulanır.</li>
            </ul>
          </div>
        </section>
      </div>

      {/* Contact band */}
      <section
        className="bg-[#35452E] py-8 text-white md:py-10"
        aria-labelledby="toptan-contact-heading"
      >
        <div className="mx-auto max-w-[1440px] px-4 text-center md:px-6 lg:px-8">
          <h2 id="toptan-contact-heading" className="font-playfair text-xl font-semibold md:text-2xl">
            Birlikte Çalışalım
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/85 md:text-base">
            İşletmenize özel ürün seçenekleri ve toptan fiyat teklifleri için bizimle iletişime geçin.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
            <WhatsAppSupportLink
              message={WHATSAPP_WHOLESALE_QUOTE_MESSAGE}
              source="wholesale_contact_band"
              className="inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-white px-6 text-base font-semibold text-[#35452E] transition-colors hover:bg-[#F7F3E8] sm:w-auto"
            >
              WhatsApp&apos;tan Teklif Al
            </WhatsAppSupportLink>
            <a
              href="tel:+905532350634"
              className="inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg border border-white/35 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
            >
              Bizi Arayın
            </a>
          </div>
        </div>
      </section>

      {/* Quote modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="toptan-modal-title"
            tabIndex={-1}
            className="w-full max-w-lg rounded-xl bg-white outline-none px-6 py-6 md:px-8 md:py-7"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 id="toptan-modal-title" className="text-xl font-semibold text-[#242424] md:text-2xl">
                Toptan Satış İçin Bizimle İletişime Geçin
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-2 text-[#242424]/55 transition-colors hover:bg-[#F7F3E8] hover:text-[#242424]"
                aria-label="Kapat"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#242424]/75">
              İşletmenize özel toptan fiyat teklifi almak için aşağıdaki iletişim kanallarından
              birini seçebilirsiniz.
            </p>
            <div className="mt-6 grid gap-3">
              <WhatsAppSupportLink
                message={WHATSAPP_WHOLESALE_QUOTE_MESSAGE}
                source="wholesale_quote_modal"
                className="inline-flex items-center justify-center rounded-lg bg-[#35452E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2a3724]"
              >
                WhatsApp&apos;tan Yazın
              </WhatsAppSupportLink>
              <a
                href="tel:+905532350634"
                className="inline-flex items-center justify-center rounded-lg border border-[#E8E2D8] px-5 py-3 text-sm font-semibold text-[#242424] transition-colors hover:bg-[#F7F3E8]"
              >
                Hemen Arayın
              </a>
              <a
                href="mailto:mustafaerenalkan@gmail.com"
                className="inline-flex items-center justify-center rounded-lg border border-[#E8E2D8] px-5 py-3 text-sm font-semibold text-[#242424] transition-colors hover:bg-[#F7F3E8]"
              >
                E-posta Gönderin
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Stand lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Market standı görsel önizleme"
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-[#242424] md:right-6 md:top-6"
            aria-label="Kapat"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="relative flex max-h-[90vh] w-full max-w-5xl items-center justify-center">
            <Image
              src={STAND_SLIDES[lightboxIndex].src}
              alt={STAND_SLIDES[lightboxIndex].alt}
              width={1920}
              height={1080}
              className="max-h-[85vh] w-auto object-contain"
            />

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? null : (prev === 0 ? STAND_SLIDES.length - 1 : prev - 1)
                );
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 md:left-0"
              aria-label="Önceki görsel"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === null ? null : (prev + 1) % STAND_SLIDES.length
                );
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 md:right-0"
              aria-label="Sonraki görsel"
            >
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function getFocusableElements(container: HTMLElement | null) {
  if (!container) return [];
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ];
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(selectors.join(",")));
  return nodes.filter((el) => !el.hasAttribute("disabled") && !el.getAttribute("aria-hidden"));
}