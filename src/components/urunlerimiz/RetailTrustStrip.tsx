import { History, Lock, Package, Home } from 'lucide-react';

const TRUST_ITEMS = [
  { label: "2004'ten beri", Icon: History },
  { label: 'Güvenli ödeme', Icon: Lock },
  { label: 'Türkiye geneline gönderim', Icon: Package },
  { label: 'Kapıda ödeme seçeneği', Icon: Home },
] as const;

export default function RetailTrustStrip() {
  return (
    <section className="border-b border-[#E8E2D8]/60 bg-white py-2.5 md:bg-[#FAFAF8] md:py-2">
      <div className="container mx-auto max-w-6xl px-4">
        <ul className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
          {TRUST_ITEMS.map(({ label, Icon }) => (
            <li
              key={label}
              className="flex items-center gap-2 text-[#242424] text-xs sm:text-sm leading-snug"
            >
              <Icon
                className="h-4 w-4 shrink-0 text-[#35452E]"
                strokeWidth={1.75}
                aria-hidden
              />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}