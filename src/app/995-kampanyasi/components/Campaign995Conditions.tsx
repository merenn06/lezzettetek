import { CAMPAIGN_995_PRICE } from '@/lib/campaign995/packages';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';

export default function Campaign995Conditions() {
  const priceLabel = CAMPAIGN_995_PRICE.toLocaleString('tr-TR');
  const thresholdLabel = FREE_SHIPPING_THRESHOLD.toLocaleString('tr-TR', {
    maximumFractionDigits: 0,
  });

  return (
    <section
      aria-labelledby="campaign-conditions-heading"
      className="mt-10 border-t border-[#E8E2D8] pt-8 pb-10 md:mt-12 md:pb-12"
    >
      <h2
        id="campaign-conditions-heading"
        className="text-sm font-semibold uppercase tracking-wide text-[#242424]/55"
      >
        Kampanya koşulları
      </h2>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#242424]/75">
        <li>Liste fiyatı kampanya paketi başına {priceLabel} TL&apos;dir (KDV dahil kampanya fiyatı).</li>
        <li>Paket içi adetler ürün kartlarında belirtilmiştir; stoklar tükenene kadar geçerlidir.</li>
        <li>
          Ürün bedeli {thresholdLabel} TL ve üzerinde standart ücretsiz kargo eşiği geçerlidir (iki adet {priceLabel} TL
          paket bu eşiği karşılar).
        </li>
        <li>Ödeme: iyzico ile online kart veya kapıda nakit/POS.</li>
        <li>Kampanya paketleri perakende mağaza sepeti ve ödeme akışıyla aynı altyapı üzerinden işlenir.</li>
      </ul>
    </section>
  );
}