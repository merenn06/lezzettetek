'use client';

const ADVANTAGE_ITEMS: ReadonlyArray<{ id: string; label: string; highlight?: boolean }> = [
  {
    id: 'free-shipping-3000',
    label: '3.000 TL ve Üzeri Siparişlerde Kargo Ücretsiz!',
    highlight: true,
  },
  {
    id: 'gift-5000',
    label:
      '5.000 TL ve Üzeri Siparişlerde Ücretsiz Kargo + Kornişon Turşusu ve Marine Edilmiş Sarımsak Hediye!',
    highlight: true,
  },
  { id: 'since', label: "2004'ten beri" },
  {
    id: 'online-3',
    label: 'Online Ödemeye Özel %3 İndirim!',
    highlight: true,
  },
  { id: 'guest-order', label: 'Üyeliksiz kolay sipariş' },
  { id: 'cod', label: 'Kapıda ödeme seçeneği' },
];

export default function StoreAdvantageStrip() {
  return (
    <div className="border-b border-[#E8E2D8]/50 bg-white">
      <ul className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-2.5 text-[15px] font-extrabold text-[#242424] md:gap-x-10 md:text-base">
        {ADVANTAGE_ITEMS.map((item) => (
          <li
            key={item.id}
            className={`flex max-w-full items-center justify-center gap-2 text-center font-extrabold leading-snug ${
              item.highlight ? 'text-[#35452E]' : 'text-[#242424]'
            }`}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
            <span className="min-w-0 break-words">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}