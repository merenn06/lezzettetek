import { Check, ShoppingCart } from 'lucide-react';

export default function JarMixBanner() {
  return (
    <aside className="mb-5 flex items-start gap-3 rounded-xl bg-[#35452E] px-4 py-4 shadow-[0_8px_24px_rgba(53,69,46,0.18)] md:mb-6 md:gap-4 md:px-5 md:py-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/30 md:h-14 md:w-14">
        <ShoppingCart className="h-6 w-6 md:h-7 md:w-7" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-playfair text-lg font-bold leading-snug text-white md:text-2xl">
          Dilediğiniz Lezzetlerle Sepetinizi Oluşturun!
        </p>
        <p className="mt-1.5 text-sm leading-snug text-white md:text-base">
          İster aynı üründen, ister farklı lezzetlerden toplam en az 3 kavanoz seçebilirsiniz.
        </p>
        <p className="mt-2.5 flex items-start gap-2 text-sm font-semibold leading-snug text-[#E8D5A3] md:text-base">
          <Check className="mt-0.5 h-4 w-4 shrink-0 md:h-5 md:w-5" strokeWidth={2.5} aria-hidden />
          <span>Kampanya paketlerinin yanında tek kavanoz da alabilirsiniz!</span>
        </p>
      </div>
    </aside>
  );
}
