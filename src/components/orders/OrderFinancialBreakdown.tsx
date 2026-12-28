import {
  formatShippingFeeLabel,
  type OrderFinancialSummary,
} from '@/lib/orders/order-financial-summary';

type OrderFinancialBreakdownProps = {
  summary: OrderFinancialSummary;
  className?: string;
  dense?: boolean;
};

const fmt = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function OrderFinancialBreakdown({
  summary,
  className = '',
  dense = false,
}: OrderFinancialBreakdownProps) {
  const text = dense ? 'text-sm' : 'text-base';

  return (
    <div className={`space-y-2 ${text} ${className}`}>
      <div className="flex items-center justify-between gap-3 text-gray-700">
        <span>Ürün toplamı</span>
        <span className="font-semibold text-gray-900">{fmt(summary.productSubtotal)} ₺</span>
      </div>

      {summary.couponDiscount > 0 && (
        <div className="flex items-center justify-between gap-3 text-gray-700">
          <span>Kupon indirimi</span>
          <span className="font-semibold text-green-700">
            −{fmt(summary.couponDiscount)} ₺
          </span>
        </div>
      )}

      {summary.basketDiscount > 0 && (
        <div className="flex items-center justify-between gap-3 text-gray-700">
          <span>Ekstra sepet indirimi</span>
          <span className="font-semibold text-green-700">
            −{fmt(summary.basketDiscount)} ₺
          </span>
        </div>
      )}

      {summary.onlinePaymentDiscount > 0 && (
        <div className="flex items-center justify-between gap-3 text-gray-700">
          <span>Online ödeme indirimi</span>
          <span className="font-semibold text-green-700">
            −{fmt(summary.onlinePaymentDiscount)} ₺
          </span>
        </div>
      )}

      {summary.showShippingRow && (
        <div className="flex items-center justify-between gap-3 text-gray-700">
          <span>Kargo</span>
          <span className="font-semibold text-gray-900">
            {formatShippingFeeLabel(summary.shippingFee)}
          </span>
        </div>
      )}

      <div
        className={`flex items-center justify-between gap-3 border-t border-gray-200 pt-2 font-bold text-gray-900 ${
          dense ? '' : 'text-lg'
        }`}
      >
        <span>Genel toplam</span>
        <span className="text-green-700">{fmt(summary.grandTotal)} ₺</span>
      </div>
    </div>
  );
}