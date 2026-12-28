'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type { MouseEvent } from 'react';
import WickerBasket from '@/components/manav/WickerBasket';
import { useCart } from '@/contexts/CartContext';
import { isMarketProduct, marketBlockReason, MARKET_SECTIONS } from '@/lib/manav/market-product';
import type { MarketSection, Product } from '@/types/product';
import { useAddToNet } from './useAddToNet';

const SECTION_NOTES: Record<MarketSection, string> = {
  meyve: 'Kış meyveleri, çoğu bahçeden.',
  sebze: 'Sebzelerin hepsi bahçeden.',
  kok: 'Patates, soğan ve havuç bahçeden, kalanı seçme.',
};

const SIGN_TILT = ['-rotate-[1.5deg]', 'rotate-[1.5deg]', '-rotate-1'];

const formatPrice = (price: number) =>
  price.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

type MarketStallProps = {
  products: Product[];
  harvestDay: string;
};

export default function MarketStall({ products, harvestDay }: MarketStallProps) {
  const [section, setSection] = useState<MarketSection>('meyve');
  const addToNet = useAddToNet();
  const visible = products.filter((product) => product.market_section === section);

  return (
    <div className="mx-auto max-w-[1360px] px-5 pb-14 md:px-8 lg:px-10">
      <div className="flex flex-wrap gap-x-2.5 gap-y-1 sm:gap-x-4" role="group" aria-label="Tezgâh bölümleri">
        {MARKET_SECTIONS.map((item, index) => {
          const selected = item.id === section;
          return (
            <div key={item.id} className="flex flex-col items-center">
              <span aria-hidden className="h-7 w-[2px] bg-[#6E4520]" />
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setSection(item.id)}
                className={`min-h-[48px] whitespace-nowrap rounded-lg border-2 border-[#6E4520] px-3 font-caveat text-[21px] font-bold leading-none shadow-[0_3px_6px_rgba(80,45,15,0.25)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFE3CC] motion-reduce:transition-none sm:px-5 sm:text-[24px] ${SIGN_TILT[index]} ${
                  selected
                    ? 'bg-[#8B5A2B] text-[#FFFBF2]'
                    : 'bg-[#E6D3AE] text-[#4A2F16] hover:bg-[#DCC597]'
                }`}
              >
                {item.label}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section aria-label={MARKET_SECTIONS.find((item) => item.id === section)?.label}>
          {visible.length > 0 ? (
            <>
              <p className="mb-4 text-[15px] text-[#4A3B2A]">{SECTION_NOTES[section]}</p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-5">
                {visible.map((product, index) => (
                  <ProduceCard
                    key={product.id}
                    product={product}
                    priority={index < 4}
                    onAdd={addToNet}
                  />
                ))}
              </ul>
            </>
          ) : (
            <p className="rounded-2xl bg-[#FFFBF2] px-6 py-14 text-center font-caveat text-[30px] leading-tight text-[#4A2F16] shadow-[0_4px_14px_rgba(80,45,15,0.10)]">
              Tezgâh kuruluyor, yakında burada!
            </p>
          )}
        </section>

        <MarketNet harvestDay={harvestDay} />
      </div>
    </div>
  );
}

function ProduceCard({
  product,
  priority,
  onAdd,
}: {
  product: Product;
  priority: boolean;
  onAdd: (product: Product, event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const blocked = marketBlockReason(product);
  const soldOut = !blocked && product.stock <= 0;
  const disabled = Boolean(blocked) || soldOut;
  const buttonLabel =
    blocked === 'not_today' ? 'Bugün yok' : soldOut ? 'Tükendi' : 'Fileye at';

  return (
    <li className="group flex flex-col items-center rounded-2xl bg-[#FFFBF2] p-4 text-center shadow-[0_4px_14px_rgba(80,45,15,0.10)]">
      <div className="w-[140px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none">
        {product.image_url ? (
          <div className="relative aspect-square w-full overflow-hidden rounded-full">
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="140px"
              className="object-cover"
              priority={priority}
            />
          </div>
        ) : (
          <WickerBasket slug={product.slug} color={product.swatch_color} />
        )}
      </div>

      <span
        className={`mt-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
          product.origin_type === 'secme'
            ? 'bg-[#F3DFB0] text-[#6B4A12]'
            : 'bg-[#D8E6CF] text-[#2F4A2A]'
        }`}
      >
        {product.origin_type === 'secme' ? 'Ayşe Teyze seçti' : 'Bahçeden'}
      </span>

      <div className="pb-3 pt-3">
        <h3 className="text-[17px] font-bold leading-snug">{product.name}</h3>
        {product.description && (
          <p className="mt-1 text-sm leading-snug text-[#5C4B38]">{product.description}</p>
        )}
      </div>

      <p className="mb-3 mt-auto rounded-md bg-[#22302A] px-3 py-1 font-caveat text-[25px] font-bold leading-tight text-[#F2EEE3]">
        {blocked === 'no_price' ? (
          'Yakında'
        ) : (
          <>
            {formatPrice(product.price)} TL
            <span className="text-[18px] font-medium text-[#C9D2C8]">
              {' '}
              / {product.unit_label || 'kg'}
            </span>
          </>
        )}
      </p>

      <button
        type="button"
        disabled={disabled}
        onClick={(event) => onAdd(product, event)}
        aria-label={`${product.name}: ${buttonLabel}`}
        className="min-h-[44px] w-full rounded-full border-2 border-[#22302A] bg-white px-4 text-[15px] font-semibold text-[#22302A] transition-colors hover:bg-[#22302A] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#22302A]/25 disabled:bg-transparent disabled:text-[#22302A]/50 motion-reduce:transition-none"
      >
        {buttonLabel}
      </button>
    </li>
  );
}

function MarketNet({ harvestDay }: { harvestDay: string }) {
  const { items, getTotalItems } = useCart();
  const marketItems = items.filter((item) => isMarketProduct(item.product));

  return (
    <aside className="rounded-2xl bg-[#FFFBF2] p-6 shadow-[0_4px_14px_rgba(80,45,15,0.10)]">
      <div className="flex items-center gap-4">
        <NetIcon />
        <div>
          <h2 className="font-fraunces text-[26px] font-bold leading-tight">Pazar filen</h2>
          <p className="mt-1 text-sm leading-snug text-[#5C4B38]">
            {getTotalItems()} ürün · kavanozlarla aynı sepette
          </p>
        </div>
      </div>

      {marketItems.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {marketItems.map((item) => (
            <li
              key={item.product.id}
              className="rounded-full bg-[#EFE3CC] px-3 py-1 text-sm font-medium"
            >
              {item.product.name}
              {item.quantity > 1 ? ` × ${item.quantity}` : ''}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 font-caveat text-[23px] leading-tight text-[#4A2F16]">
          Filen boş. Bir sepete uğra!
        </p>
      )}

      <Link
        href="/cart"
        className="mt-5 flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#35452E] px-4 font-semibold text-white transition-colors hover:bg-[#2a3724] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        Sepete geç
      </Link>
      <p className="mt-4 text-[13px] leading-relaxed text-[#5C4B38]">
        Taze ürünler {harvestDay} hasadıyla yola çıkar. Kavanoz siparişin varsa birlikte gönderilir.
      </p>
    </aside>
  );
}

function NetIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 52 64"
      className="h-16 w-[52px] shrink-0"
      fill="none"
      stroke="#B23A2B"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 22C15 9 19 4 26 4s11 5 11 18" />
      <path d="M4 22h44l-5 32a7 7 0 0 1-7 6H16a7 7 0 0 1-7-6L4 22Z" />
      <path strokeWidth="1.5" d="M12 22 40 60M22 22l21 29M32 22l13 18M40 22 12 60M30 22 9 51M20 22 7 40" />
    </svg>
  );
}
