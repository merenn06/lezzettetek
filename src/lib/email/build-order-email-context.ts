import { supabase } from '@/lib/supabaseClient';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import { buildWhatsappUrl } from '@/lib/whatsapp/build-whatsapp-url';
import { resolvePublicSiteUrl } from './brand';
import { formatOrderPaymentMethodLabel } from './payment-method-label';
import type { OrderEmailContext, OrderEmailLineItem } from './order-mail-types';
import {
  buildOrderFinancialSummaryFromStoredOrder,
  sumOrderLinesProductSubtotal,
} from '@/lib/orders/order-financial-summary';

type OrderRow = {
  id: string;
  created_at: string;
  customer_name: string;
  email: string | null;
  customer_email: string | null;
  phone: string;
  address: string;
  city: string;
  district: string;
  payment_method: string;
  shipping_payment_type?: string | null;
  total_price: number | string;
  discount_amount?: number | string | null;
  online_payment_discount_amount?: number | string | null;
  shipping_fee?: number | string | null;
  notes?: string | null;
};

export async function buildOrderEmailContextFromId(
  orderId: string
): Promise<OrderEmailContext | null> {
  if (!supabase || !orderId.trim()) return null;

  const { data: order, error } = await supabase
    .from('orders')
    .select(
      'id, created_at, customer_name, email, customer_email, phone, address, city, district, payment_method, shipping_payment_type, total_price, discount_amount, online_payment_discount_amount, shipping_fee, notes'
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error || !order) return null;

  return buildOrderEmailContextFromOrder(order as OrderRow, orderId);
}

export async function buildOrderEmailContextFromOrder(
  order: OrderRow,
  orderId: string
): Promise<OrderEmailContext | null> {
  if (!supabase) return null;

  const { data: itemRows } = await supabase
    .from('order_items')
    .select('product_id, quantity, unit_price, price, line_total, line_type, order_custom_box_id')
    .eq('order_id', orderId);

  const retailProductIds = [
    ...new Set(
      (itemRows ?? [])
        .filter((r) => {
          const lineType = r.line_type as string | null;
          return (
            lineType !== 'custom_box' &&
            String(r.product_id) !== CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID
          );
        })
        .map((r) => String(r.product_id))
    ),
  ];
  const productNames = new Map<string, string>();
  if (retailProductIds.length > 0) {
    const { data: products } = await supabase
      .from('products')
      .select('id, name')
      .in('id', retailProductIds);
    for (const p of products ?? []) {
      productNames.set(String(p.id), String(p.name));
    }
  }

  const { data: boxes } = await supabase
    .from('order_custom_boxes')
    .select('id, label, final_price')
    .eq('order_id', orderId);

  const boxById = new Map(
    (boxes ?? []).map((b) => [b.id as string, b as { id: string; label: string; final_price: number }])
  );

  const lineItems: OrderEmailLineItem[] = [];
  const productSubtotalLines: Array<{ line_total: number }> = [];
  const customBoxPrices: Array<{ final_price: number }> = [];

  for (const row of itemRows ?? []) {
    const lineType = row.line_type as string | null;
    const isCustomBox =
      lineType === 'custom_box' ||
      String(row.product_id) === CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID;

    if (isCustomBox) {
      const boxId = row.order_custom_box_id as string | null;
      const box = boxId ? boxById.get(boxId) : null;
      const label = box?.label ?? 'Özel kutu';
      const finalPrice = Number(box?.final_price ?? row.unit_price ?? row.price ?? 0);
      customBoxPrices.push({ final_price: finalPrice });

      const detailLines: string[] = [];
      if (boxId) {
        const { data: boxLines } = await supabase
          .from('order_custom_box_lines')
          .select('display_name, quantity, unit_jar_price')
          .eq('order_custom_box_id', boxId);
        for (const bl of boxLines ?? []) {
          detailLines.push(
            `${bl.quantity} × ${bl.display_name} (${Number(bl.unit_jar_price).toFixed(2)} ₺)`
          );
        }
      }

      lineItems.push({
        title: `Kendi kutunu oluştur — ${label}`,
        quantity: 1,
        unitPrice: finalPrice,
        detailLines: detailLines.length ? detailLines : undefined,
      });
      continue;
    }

    const name =
      productNames.get(String(row.product_id))?.trim() ||
      `Ürün ${String(row.product_id).slice(0, 8)}`;
    const unit = Number(row.unit_price ?? row.price ?? 0);
    const qty = Number(row.quantity);
    const lineTotal = Number(row.line_total ?? unit * qty);
    productSubtotalLines.push({ line_total: lineTotal });
    lineItems.push({
      title: name,
      quantity: qty,
      unitPrice: unit,
    });
  }

  const financialSummary = buildOrderFinancialSummaryFromStoredOrder(
    order,
    sumOrderLinesProductSubtotal({
      orderItems: productSubtotalLines,
      customBoxes: customBoxPrices,
    })
  );

  const customerEmail = (order.customer_email ?? order.email ?? '').trim();
  const addressBlock = [order.address, `${order.district} / ${order.city}`, order.phone]
    .filter(Boolean)
    .join('\n');

  const whatsAppMessage = `Merhaba, ${orderId} numaralı siparişim hakkında destek almak istiyorum.`;
  const paymentMethod = order.payment_method;

  return {
    orderId,
    createdAt: order.created_at,
    customerName: order.customer_name,
    customerEmail,
    phone: order.phone,
    addressBlock,
    paymentMethodLabel: formatOrderPaymentMethodLabel({
      payment_method: paymentMethod,
      shipping_payment_type: order.shipping_payment_type,
    }),
    financialSummary,
    lineItems,
    whatsAppUrl: buildWhatsappUrl(whatsAppMessage),
    siteUrl: resolvePublicSiteUrl(),
    showHavaleBankBlock: paymentMethod === 'havale',
  };
}