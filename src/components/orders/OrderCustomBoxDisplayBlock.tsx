import type { OrderCustomBoxDisplay } from '@/lib/orders/customer-orders';

type Props = {
  box: OrderCustomBoxDisplay;
  formatPrice: (n: number) => string;
};

export default function OrderCustomBoxDisplayBlock({ box, formatPrice }: Props) {
  return (
    <li className="rounded-lg border border-[#35452E]/15 bg-[#F7F3E8]/50 p-3">
      <div className="flex justify-between gap-3 text-sm font-medium text-gray-900">
        <span>Kendi Kutunu Oluştur – {box.label}</span>
        <span className="shrink-0">{formatPrice(box.final_price)} ₺</span>
      </div>
      {box.lines.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-gray-700">
          {box.lines.map((line, idx) => (
            <li key={idx}>
              {line.quantity} × {line.display_name}
              {line.gramaj ? ` (${line.gramaj})` : ''}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}