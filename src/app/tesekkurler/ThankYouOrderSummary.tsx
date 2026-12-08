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
import { fetchOrderIfViewTokenValid } from '@/lib/orders/verify-order-view-access';
import { supabase } from '@/lib/supabaseClient';

type ThankYouOrderSummaryProps = {
  orderId: string;
  accessToken: string;
};

export default async function ThankYouOrderSummary({
  orderId,
  accessToken,
}: ThankYouOrderSummaryProps) {
  const order = await fetchOrderIfViewTokenValid(orderId, accessToken);
  if (!order || !supabase) {
    return null;
  }

  const [items, boxes] = await Promise.all([
    fetchOrderItemsForDisplay(supabase, orderId),
    fetchOrderCustomBoxesForDisplay(supabase, orderId),
  ]);

  if (items.length === 0 && boxes.length === 0) {
    return null;
  }

  const linesSubtotal = sumOrderLinesProductSubtotal({
    orderItems: items,
    customBoxes: boxes.map((b) => ({ final_price: b.final_price })),
  });

  const summary = buildOrderFinancialSummaryFromStoredOrder(
    { ...order, total_price: order.total_price ?? 0 },
    linesSubtotal
  );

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