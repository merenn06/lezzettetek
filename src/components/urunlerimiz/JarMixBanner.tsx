import { ShoppingCart } from 'lucide-react';

export default function JarMixBanner() {
  return (
    <aside className="mb-5 flex items-start gap-3 rounded-xl border border-[#E8E2D8] bg-[#F7F3E8] px-3.5 py-3 md:mb-6 md:px-4 md:py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#35452E] shadow-[0_1px_2px_rgba(36,36,36,0.06)]">
        <ShoppingCart className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-playfair text-[15px] font-semibold leading-snug text-[#242424] md:text-base">
          Sevdiğiniz lezzetleri bir araya getirin!
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-[#242424]/75 md:text-sm">
          Dilediğiniz kavanoz ürünlerinden en az 3 adet seçerek kendi siparişinizi oluşturabilirsiniz.
        </p>
      </div>
    </aside>
  );
}
