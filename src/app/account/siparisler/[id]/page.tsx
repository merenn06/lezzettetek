import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import OrderFinancialBreakdown from '@/components/orders/OrderFinancialBreakdown';
import OrderCustomBoxDisplayBlock from '@/components/orders/OrderCustomBoxDisplayBlock';
import { getUser } from '@/lib/auth/actions';
import { isCustomerOrderAccessDisabled } from '@/lib/auth/customer-auth';
import {
  fetchCustomerOrderByIdForSession,
  fetchOrderCustomBoxesForDisplay,
  fetchOrderItemsForDisplay,
} from '@/lib/orders/customer-orders';
import {
  buildOrderFinancialSummaryFromStoredOrder,
  sumOrderLinesProductSubtotal,
} from '@/lib/orders/order-financial-summary';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
};

function formatPrice(n: number) {
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function AccountOrderDetailPage({ params }: Props) {
  const user = await getUser();
  if (!user) {
    redirect('/login?next=/account');
  }

  if (isCustomerOrderAccessDisabled()) {
    redirect('/account');
  }

  const { id: orderId } = await params;
  const supabase = await createSupabaseServerClient();
  const order = await fetchCustomerOrderByIdForSession(supabase, orderId);
  if (!order) {
    notFound();
  }

  const [items, boxes] = await Promise.all([
    fetchOrderItemsForDisplay(supabase, orderId),
    fetchOrderCustomBoxesForDisplay(supabase, orderId),
  ]);

  const linesSubtotal = sumOrderLinesProductSubtotal({
    orderItems: items,
    customBoxes: boxes.map((b) => ({ final_price: b.final_price })),
  });
  const summary = buildOrderFinancialSummaryFromStoredOrder(order, linesSubtotal);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-amber-50 py-12 px-4">
      <div className="container mx-auto max-w-2xl">
        <Link href="/account" className="text-sm font-medium text-green-800 hover:underline">
          ← Hesabım
        </Link>

        <div className="mt-4 rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="text-2xl font-bold text-gray-900">Sipariş detayı</h1>
          <p className="mt-1 font-mono text-sm text-gray-600">{order.id}</p>
          <p className="mt-1 text-sm text-gray-500">{formatDate(order.created_at)}</p>

          <ul className="mt-6 space-y-3 border-b border-gray-100 pb-6 text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 text-gray-800">
                <span>
                  {item.product_name} ×{item.quantity}
                </span>
                <span className="font-medium">{formatPrice(item.line_total)} ₺</span>
              </li>
            ))}
            {boxes.map((box) => (
              <OrderCustomBoxDisplayBlock key={box.id} box={box} formatPrice={formatPrice} />
            ))}
          </ul>

          <div className="mt-6">
            <OrderFinancialBreakdown summary={summary} dense />
          </div>
        </div>
      </div>
    </div>
  );
}