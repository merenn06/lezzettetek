import OrderFinancialBreakdown from '@/components/orders/OrderFinancialBreakdown';
import OrderCustomBoxDisplayBlock from '@/components/orders/OrderCustomBoxDisplayBlock';
import {
  fetchOrderCustomBoxesForDisplay,
  fetchOrderItemsForDisplay,
} from '@/lib/orders/customer-orders';
import {
  buildOrderFinancialSummaryFromStoredOrder,
  sumOrderLinesProductSubtotal,
} from '@/lib/orders/order-financial-summary';
import { supabase } from '@/lib/supabaseClient';

type ThankYouOrderSummaryProps = {
  orderId: string;
};

async function fetchOrderHeader(orderId: string) {
  if (!supabase) return null;
  const { data } = await supabase
    .from('orders')
    .select(
      'total_price, discount_amount, online_payment_discount_amount, shipping_fee'
    )
    .eq('id', orderId)
    .maybeSingle();
  return data;
}

export default async function ThankYouOrderSummary({
  orderId,
}: ThankYouOrderSummaryProps) {
  const [order, items, boxes] = await Promise.all([
    fetchOrderHeader(orderId),
    fetchOrderItemsForDisplay(orderId),
    fetchOrderCustomBoxesForDisplay(orderId),
  ]);

  if (!order || (items.length === 0 && boxes.length === 0)) {
    return null;
  }

  const linesSubtotal = sumOrderLinesProductSubtotal({
    orderItems: items,
    customBoxes: boxes.map((b) => ({ final_price: b.final_price })),
  });

  const summary = buildOrderFinancialSummaryFromStoredOrder(order, linesSubtotal);

  const formatPrice = (n: number) =>
    n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="mt-8 rounded-xl border border-green-100 bg-green-50/40 p-6 text-left">
      <h2 className="mb-4 text-lg font-semibold text-gray-900">Sipariş özeti</h2>

      <ul className="mb-6 space-y-2 text-sm text-gray-800">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span>
              {item.product_name}{' '}
              <span className="text-gray-500">×{item.quantity}</span>
            </span>
            <span className="shrink-0 font-medium">{formatPrice(item.line_total)} ₺</span>
          </li>
        ))}
        {boxes.map((box) => (
          <OrderCustomBoxDisplayBlock key={box.id} box={box} formatPrice={formatPrice} />
        ))}
      </ul>

      <OrderFinancialBreakdown summary={summary} dense />
    </div>
  );
}