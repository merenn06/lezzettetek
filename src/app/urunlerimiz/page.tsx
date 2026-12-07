import type { Metadata } from 'next';
import { Suspense } from 'react';
import UrunlerimizClient from './UrunlerimizClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ürünlerimiz | Tek Lezzet',
  description:
    'Tek Lezzet kavanoz ürünleri: geleneksel lezzetler, güvenli ödeme ve Türkiye geneline kargo. Perakende satış ürünlerimizi keşfedin.',
};

export default function UrunlerimizPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full bg-white min-h-[50vh] flex items-center justify-center text-gray-600">
          Ürünler yükleniyor...
        </div>
      }
    >
      <UrunlerimizClient />
    </Suspense>
  );
}
