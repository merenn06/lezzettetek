'use client';

import { Lock, ShieldCheck, Truck, Home, Gift } from 'lucide-react';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { formatFreeShippingAnnouncement } from '@/lib/shipping';
import { FREE_SHIPPING_PROMO_TRUST_LABEL } from '@/lib/shipping/free-shipping-promo';

const freeShippingLabel = formatFreeShippingAnnouncement();

const TRUST_ITEMS = [
  { label: 'Güvenli ödeme', Icon: Lock },
  { label: 'Kapıda ödeme seçeneği', Icon: Home },
  {
    label: 'Yurtiçi Kargo ile gönderim; siparişiniz genelde 1–3 iş günü içinde kargoya verilir',
    Icon: ShieldCheck,
  },
] as const;

export default function ProductDetailTrustInfo() {
  const promoActive = useFreeShippingPromoActive();
  const shippingItem = {
    label: promoActive ? FREE_SHIPPING_PROMO_TRUST_LABEL : freeShippingLabel,
    Icon: Truck,
  };

  return (
    <ul className="grid gap-3 border-t border-[#E8E2D8]/60 pt-4 text-[#242424] sm:grid-cols-2">
      <li className="flex gap-2.5 text-sm leading-snug sm:col-span-2 md:text-[15px]">
        <Gift className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#35452E]" strokeWidth={2} aria-hidden />
        <div className="min-w-0 break-words">
          <p className="font-extrabold text-[#35452E]">
            5.000 TL VE ÜZERİ ALIŞVERİŞLERDE 2 ÜRÜN HEDİYE!
          </p>
          <p className="mt-0.5 text-xs font-semibold text-[#242424]/85 md:text-sm">
            HEDİYE ÜRÜNLERİ: KORNİŞON TURŞUSU VE MARİNE EDİLMİŞ SARIMSAK
          </p>
        </div>
      </li>
      {[shippingItem, ...TRUST_ITEMS].map(({ label, Icon }) => (
        <li key={label} className="flex gap-2.5 text-sm leading-snug md:text-[15px]">
          <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#35452E]" strokeWidth={1.75} aria-hidden />
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}