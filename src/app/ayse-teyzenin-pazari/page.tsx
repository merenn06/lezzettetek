import type { Metadata } from 'next';
import { Caveat, Fraunces } from 'next/font/google';
import { supabase } from '@/lib/supabaseClient';
import { HARVEST_INFO } from '@/lib/manav/harvest-info';
import { isManavEnabled } from '@/lib/manav/is-manav-enabled';
import { MARKET_SALES_CHANNEL, normalizeMarketProduct } from '@/lib/manav/market-product';
import { applyRetailSinglePrices } from '@/lib/products/retail-single-price';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import type { Product } from '@/types/product';
import ComingSoon from './ComingSoon';
import JarBand from './JarBand';
import MarketStall from './MarketStall';

export const revalidate = 60;

export const metadata: Metadata = isManavEnabled()
  ? {
      title: "Ayşe Teyze'nin Pazarı | Tek Lezzet",
      description:
        "Ayşe Teyze'nin bahçesinden taze meyve ve sebze, kavanozlarınızla aynı kutuda.",
    }
  : {
      title: "Ayşe Teyze'nin Pazarı – Çok Yakında | Tek Lezzet",
      description: "Ayşe Teyze'nin tezgâhından mevsim meyve ve sebzeleri çok yakında kapınızda.",
      robots: { index: false, follow: true },
    };

const fraunces = Fraunces({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-fraunces',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-caveat',
  display: 'swap',
});

async function fetchMarketProducts(): Promise<Product[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('sales_channel', MARKET_SALES_CHANNEL)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) {
    console.error('[ayse-teyzenin-pazari] products', error);
    return [];
  }
  return ((data ?? []) as Product[]).map(normalizeMarketProduct);
}

/** Alt bant: Enginar Salatası (tekli), 9 kavanoz paketi ve soslu enginar. */
async function fetchBandProducts(): Promise<Product[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('sales_channel', RETAIL_SALES_CHANNEL)
    .eq('is_active', true)
    .or('slug.ilike.*enginar-salatasi*,slug.in.(9-kavanoz-lezzet-paketi,soslu-enginar)');
  if (error) {
    console.error('[ayse-teyzenin-pazari] band', error);
    return [];
  }
  const products = applyRetailSinglePrices((data ?? []) as Product[]).map((product) => ({
    ...product,
    image_url: product.image_url?.trim() ?? '',
  }));
  return [
    products.find((p) => p.slug.includes('enginar-salatasi')),
    products.find((p) => p.slug === '9-kavanoz-lezzet-paketi'),
    products.find((p) => p.slug === 'soslu-enginar'),
  ].filter((p): p is Product => Boolean(p));
}

export default async function MarketPage() {
  if (!isManavEnabled()) return <ComingSoon />;

  const [products, bandProducts] = await Promise.all([fetchMarketProducts(), fetchBandProducts()]);
  const todayNames = products
    .filter((product) => product.is_available_today === true)
    .slice(0, 6)
    .map((product) => product.name);

  return (
    <main className={`${fraunces.variable} ${caveat.variable} bg-[#EFE3CC] text-[#2B2118]`}>
      <section className="border-b-[12px] border-[#8B5A2B] bg-[#22302A]">
        <div className="mx-auto grid max-w-[1360px] gap-8 px-5 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:gap-8 lg:px-10 lg:pb-10 lg:pt-12">
          <div>
            <h1 className="font-fraunces text-[40px] font-bold leading-[1.08] text-[#F2EEE3] md:text-[60px]">
              Ayşe Teyze&apos;nin Pazarı
            </h1>
            <p className="mt-4 max-w-[540px] text-base leading-relaxed text-[#C9D2C8] md:text-lg">
              Sepetlerin arasında dolaş, filene at. Bahçeden olanlar Ayşe Teyze&apos;nin
              toprağından, seçme olanları kendi eliyle seçiyor.
            </p>
          </div>
          <div className="font-caveat text-[24px] leading-[1.35] text-[#F2EEE3] lg:-rotate-1 lg:pl-6">
            <p className="text-[27px] font-semibold text-[#E9C46A]">Bugün tezgâhta:</p>
            <p>{todayNames.length > 0 ? `${todayNames.join(', ')}...` : 'Tezgâh kuruluyor...'}</p>
            <p className="mt-1 text-[#C9D2C8]">
              Hasat: {HARVEST_INFO.harvestDay} · Son sipariş: {HARVEST_INFO.lastOrder}
            </p>
          </div>
        </div>
      </section>

      <MarketStall products={products} harvestDay={HARVEST_INFO.harvestDay} />
      <JarBand products={bandProducts} />
    </main>
  );
}
