'use client';

import Image from 'next/image';
import Link from 'next/link';
import { isFreeShippingEligible } from '@/lib/shipping';
import type { Product } from '@/types/product';
import { useAddToNet } from './useAddToNet';

const formatPrice = (price: number) =>
  price.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Bandın kısa adı ve notu. Fiyat her zaman ürün kaydından gelir. */
function bandCopy(product: Product): { title: string; note: string } {
  const price = `${formatPrice(product.price)} TL`;
  if (product.slug === '9-kavanoz-lezzet-paketi') {
    const shipping = isFreeShippingEligible(product.price) ? ' · kargo bedava' : '';
    return { title: '9 Kavanoz Lezzet Paketi', note: `Dokuz ürün · ${price}${shipping}` };
  }
  if (product.slug === 'soslu-enginar') {
    return { title: "4'lü Enginar Salatası", note: `4 al 3 öde · 4 kavanoz ${price}` };
  }
  return { title: 'Enginar Salatası', note: `Tek kavanoz · ${price}` };
}

export default function JarBand({ products }: { products: Product[] }) {
  const addToNet = useAddToNet();

  return (
    <section className="border-t-2 border-dashed border-[#A8733B] bg-[#E2D2B0]">
      <div className="mx-auto max-w-[1360px] px-5 py-12 md:px-8 lg:px-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="font-caveat text-[27px] font-semibold leading-tight text-[#B23A2B]">
              Filenin yanına bir kavanoz?
            </p>
            <h2 className="mt-1 font-fraunces text-[28px] font-bold leading-tight md:text-[36px]">
              Kavanozlarımız da aynı kutuda gelir
            </h2>
          </div>
          <Link
            href="/urunlerimiz"
            className="inline-flex min-h-[44px] shrink-0 items-center font-semibold underline underline-offset-4 hover:text-[#35452E]"
          >
            Tüm ürünlerimiz →
          </Link>
        </div>

        {products.length > 0 && (
          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const { title, note } = bandCopy(product);
              return (
                <li
                  key={product.id}
                  className="flex items-center gap-4 rounded-2xl bg-[#FFFBF2] p-4 shadow-[0_4px_14px_rgba(80,45,15,0.10)]"
                >
                  <div className="relative h-[116px] w-[92px] shrink-0">
                    {product.image_url && (
                      <Image
                        src={product.image_url}
                        alt=""
                        fill
                        sizes="92px"
                        className="object-contain mix-blend-multiply"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-bold leading-snug">{title}</h3>
                    <p className="mt-1 text-sm leading-snug text-[#5C4B38]">{note}</p>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={(event) => addToNet(product, event)}
                      aria-label={`${title}: Fileye at`}
                      className="mt-3 min-h-[44px] rounded-full bg-[#35452E] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2a3724] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
                    >
                      Fileye at
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
