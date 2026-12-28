import { supabase } from '@/lib/supabaseClient';
import { evaluateJarMinimum } from '@/lib/cart/minimum-jars';
import { isMarketProduct, marketBlockReason } from '@/lib/manav/market-product';
import {
  RETAIL_SINGLE_PACK_REFERENCE,
  singlePriceFromPack,
} from '@/lib/products/retail-single-price';
import { computeOrderTotals } from '@/lib/shipping/order-totals';
import {
  FREE_SHIPPING_PROMO_TAG,
  isFreeShippingPromoActive,
  resolveFreeShippingPromoCart,
} from '@/lib/shipping/free-shipping-promo';
import { resolveOnlinePaymentDiscountParams } from '@/lib/payment/online-discount-math';
import { fetchOnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings.server';
import type { OnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-math';
import type { OrderTotals } from '@/lib/shipping/order-totals';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import type { ResolvedCustomBoxForOrder } from '@/lib/custom-box/resolve-order';
import { commitCustomBoxStockForLines, restoreCustomBoxLineStock } from '@/lib/custom-box/stock';
import {
  deductProductStockForOrderItems,
  restoreProductStockForOrderItems,
} from '@/lib/orders/product-stock';
import { isCustomBoxInfrastructureReady } from '@/lib/custom-box/infrastructure';
import { basketDiscountTag } from '@/lib/shipping/basket-discount';
import { normalizeCustomerShippingFeeSnapshot } from '@/lib/orders/order-financial-summary';
import { isOrderShippingFeeColumnReady } from '@/lib/orders/shipping-fee-column';
import { isOrderUserIdColumnReady } from '@/lib/orders/order-user-id-column';

export type OrderItemInput = {
  product_id: string; // UUID
  product_name: string;
  unit_price: number;
  quantity: number;
  /** Veritabanından gelir; kargo kampanyası paketleri slug ile tanır */
  product_slug?: string | null;
  sales_channel?: string | null;
};

export type RawOrderLineInput = {
  product_id: string;
  quantity: number;
  product_name?: string;
  unit_price?: number;
};

export type CreateOrderInput = {
  customer_name: string;
  phone: string;
  email?: string | null;
  address: string;
  city: string;
  district: string;
  note?: string | null;
  payment_method: 'havale' | 'kapida' | 'iyzico' | 'cod';
  shipping_payment_type?: "cash" | "card" | null; // COD tahsilat tipi (nakit/kart)
  invoice_type?: 'individual' | 'corporate';
  invoice_company_name?: string | null;
  invoice_tax_number?: string | null;
  invoice_tax_office?: string | null;
  campaign_code?: string | null;
  discount_amount?: number | null;
};

/**
 * Resolves cart lines from the database — ignores client-supplied prices and names.
 */
export async function resolveOrderItemsFromDatabase(
  items: RawOrderLineInput[]
): Promise<OrderItemInput[]> {
  if (!supabase) {
    throw new Error('Supabase client başlatılamadı. Env değişkenlerini kontrol et.');
  }

  if (!items || items.length === 0) {
    return [];
  }

  const quantityByProductId = new Map<string, number>();

  for (const [index, item] of items.entries()) {
    const productId = String(item.product_id || '').trim();
    if (!productId) {
      throw new Error(`Geçersiz ürün satırı (index ${index}): product_id zorunlu.`);
    }

    const quantity = item.quantity;
    if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(
        `Geçersiz ürün satırı (index ${index}): quantity pozitif tam sayı olmalı.`
      );
    }

    quantityByProductId.set(
      productId,
      (quantityByProductId.get(productId) || 0) + quantity
    );
  }

  const productIds = [...quantityByProductId.keys()];

  const { data: products, error: productsError } = await supabase
    .from('products')
    // is_available_today migration'dan önce yok; adıyla seçmek bütün siparişleri bozar.
    .select('*')
    .in('id', productIds);

  if (productsError) {
    console.error('[orders] product lookup failed:', productsError);
    throw new Error('Ürün bilgileri doğrulanırken bir hata oluştu.');
  }

  if (!products || products.length !== productIds.length) {
    throw new Error('Sepetinizde geçersiz veya satışta olmayan ürün bulunuyor.');
  }

  const productById = new Map(products.map((p) => [p.id, p]));

  const packSlugs = [
    ...new Set(
      products
        .map((product) => RETAIL_SINGLE_PACK_REFERENCE[String(product.slug ?? '')]?.packSlug)
        .filter((slug): slug is string => Boolean(slug))
    ),
  ];
  const packPriceBySlug = new Map<string, number>();
  if (packSlugs.length > 0) {
    const { data: packRows, error: packError } = await supabase
      .from('products')
      .select('slug, price')
      .in('slug', packSlugs)
      .eq('sales_channel', 'retail')
      .eq('is_active', true);
    if (packError) {
      console.error('[orders] pack price lookup failed:', packError);
      throw new Error('Ürün fiyatları doğrulanırken bir hata oluştu.');
    }
    for (const pack of packRows ?? []) {
      const price = Number(pack.price);
      if (pack.slug && Number.isFinite(price)) packPriceBySlug.set(String(pack.slug), price);
    }
  }

  const resolved: OrderItemInput[] = [];

  for (const [productId, quantity] of quantityByProductId) {
    const product = productById.get(productId);
    if (!product) {
      throw new Error('Sepetinizde geçersiz veya satışta olmayan ürün bulunuyor.');
    }

    if (product.is_active === false) {
      throw new Error(`"${product.name}" şu anda satışta değil.`);
    }

    const salesChannel = product.sales_channel ?? 'retail';
    let unitPrice: number;

    if (salesChannel === 'campaign_995') {
      throw new Error(`"${product.name}" için 995 TL kampanyası sona erdi.`);
    } else if (salesChannel === 'retail') {
      const reference = RETAIL_SINGLE_PACK_REFERENCE[String(product.slug ?? '')];
      const packPrice = reference ? packPriceBySlug.get(reference.packSlug) : undefined;
      unitPrice =
        reference && typeof packPrice === 'number'
          ? singlePriceFromPack(packPrice, reference.packQuantity)
          : Number(product.price);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(`"${product.name}" için geçersiz fiyat.`);
      }
    } else if (isMarketProduct(product)) {
      if (marketBlockReason(product)) {
        throw new Error(`"${product.name}" bugün satışta değil. Lütfen sepetinizden çıkarın.`);
      }
      unitPrice = Number(product.price);
    } else {
      throw new Error(`"${product.name}" bu kanaldan sipariş edilemez.`);
    }

    const stock = Number(product.stock);
    if (Number.isFinite(stock) && quantity > stock) {
      throw new Error(`"${product.name}" için yeterli stok yok (kalan: ${stock}).`);
    }

    resolved.push({
      product_id: productId,
      product_name: String(product.name),
      unit_price: unitPrice,
      quantity,
      product_slug: product.slug ?? null,
      sales_channel: salesChannel,
    });
  }

  const jarMinimum = evaluateJarMinimum(
    [...quantityByProductId].map(([productId, quantity]) => ({
      product: productById.get(productId) ?? { name: '' },
      quantity,
    }))
  );
  if (!jarMinimum.allowed && jarMinimum.message) {
    throw new Error(jarMinimum.message);
  }

  return resolved;
}

export function orderQualifiesForFreeShippingPromo(
  items: OrderItemInput[],
  boxes: ResolvedCustomBoxForOrder[],
  now: Date
): boolean {
  return resolveFreeShippingPromoCart({
    promoActive: isFreeShippingPromoActive(now),
    lines: items.map((item) => ({
      product: {
        name: item.product_name,
        slug: item.product_slug,
        sales_channel: item.sales_channel,
      },
      quantity: item.quantity,
    })),
    boxes,
  }).applies;
}

type CommittedBoxRollback = {
  orderCustomBoxId: string;
  lines: Array<{ boxProductId: string; quantity: number }>;
};

async function rollbackCommittedCustomBoxes(committed: CommittedBoxRollback[]): Promise<void> {
  if (!supabase || committed.length === 0) return;

  for (const entry of [...committed].reverse()) {
    for (const line of entry.lines) {
      try {
        await restoreCustomBoxLineStock(supabase, line.boxProductId, line.quantity);
      } catch (restoreErr) {
        console.error('[custom-box] stock rollback failed', restoreErr);
      }
    }

    await supabase.from('order_items').delete().eq('order_custom_box_id', entry.orderCustomBoxId);
    await supabase.from('order_custom_box_lines').delete().eq('order_custom_box_id', entry.orderCustomBoxId);
    await supabase.from('order_custom_boxes').delete().eq('id', entry.orderCustomBoxId);
  }
}

async function persistCustomBoxesForOrder(
  orderId: string,
  boxes: ResolvedCustomBoxForOrder[]
): Promise<void> {
  if (!supabase || boxes.length === 0) return;

  const committed: CommittedBoxRollback[] = [];

  try {
    for (const box of boxes) {
      const { data: boxRow, error: boxError } = await supabase
        .from('order_custom_boxes')
        .insert({
          order_id: orderId,
          size_id: box.sizeId,
          capacity: box.capacity,
          discount_percent: box.discountPercent,
          subtotal_before_discount: box.subtotalBeforeDiscount,
          discount_amount: box.discountAmount,
          final_price: box.finalPrice,
          label: box.label,
        })
        .select('id')
        .single();

      if (boxError || !boxRow?.id) {
        throw new Error(`Kutu kaydı oluşturulamadı: ${boxError?.message ?? 'bilinmeyen'}`);
      }

      const boxId = boxRow.id as string;

      const linePayload = box.resolvedLines.map((line) => ({
        order_custom_box_id: boxId,
        custom_box_product_id: line.boxProductId,
        display_name: line.displayName,
        gramaj: line.gramaj,
        image_url: line.imageUrl,
        unit_jar_price: line.unitJarPrice,
        quantity: line.quantity,
        line_total: line.unitJarPrice * line.quantity,
        source_product_id: line.sourceProductId,
        retail_unit_price: line.retailUnitPrice,
      }));

      const { error: linesError } = await supabase.from('order_custom_box_lines').insert(linePayload);
      if (linesError) {
        throw new Error(`Kutu içeriği kaydedilemedi: ${linesError.message}`);
      }

      const { error: itemError } = await supabase.from('order_items').insert({
        order_id: orderId,
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        quantity: 1,
        unit_price: box.finalPrice,
        price: box.finalPrice,
        line_type: 'custom_box',
        order_custom_box_id: boxId,
      });

      if (itemError) {
        throw new Error(`Kutu sipariş satırı kaydedilemedi: ${itemError.message}`);
      }

      await commitCustomBoxStockForLines(
        supabase,
        box.resolvedLines.map((l) => ({
          boxProductId: l.boxProductId,
          quantity: l.quantity,
        }))
      );

      await supabase
        .from('order_custom_boxes')
        .update({ stock_committed: true })
        .eq('id', boxId);

      committed.push({
        orderCustomBoxId: boxId,
        lines: box.resolvedLines.map((l) => ({
          boxProductId: l.boxProductId,
          quantity: l.quantity,
        })),
      });
    }
  } catch (err) {
    await rollbackCommittedCustomBoxes(committed);
    throw err;
  }
}

export type CreateOrderWithItemsOptions = {
  /** Aynı HTTP isteğinde tek indirim ayarı snapshot'ı (çift fetch önlenir) */
  onlinePaymentDiscountSettings?: OnlinePaymentDiscountSettings;
  /** Aynı istekte tek karar: önizleme ve kayıt gece yarısında ayrışmaz */
  freeShippingPromo?: boolean;
};

export type CreateOrderWithItemsResult = {
  orderId: string;
  createdAt: string;
  totalPrice: number;
  totals: OrderTotals;
};

export async function createOrderWithItems(
  orderData: CreateOrderInput,
  items: OrderItemInput[],
  customBoxes: ResolvedCustomBoxForOrder[] = [],
  linkedUserId: string | null = null,
  options: CreateOrderWithItemsOptions = {}
): Promise<CreateOrderWithItemsResult> {
  if (!supabase) {
    throw new Error('Supabase client başlatılamadı. Env değişkenlerini kontrol et.');
  }

  if ((!items || items.length === 0) && customBoxes.length === 0) {
    throw new Error('Sipariş en az bir ürün veya kutu içermelidir.');
  }

  if (customBoxes.length > 0) {
    const ready = await isCustomBoxInfrastructureReady(supabase);
    if (!ready) {
      throw new Error(
        'Kutu sistemi için veritabanı migration\'ları uygulanmamış. Sipariş alınamıyor.'
      );
    }
  }

  // Calculate line totals and subtotal
  const orderItems = (items ?? []).map((item) => {
    const lineTotal = item.unit_price * item.quantity;
    return {
      ...item,
      lineTotal,
    };
  });

  const productSubtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const customBoxSubtotal = customBoxes.reduce((sum, box) => sum + box.finalPrice, 0);
  const subtotal = productSubtotal + customBoxSubtotal;

  const isCOD = orderData.payment_method === 'kapida' || orderData.payment_method === 'cod';
  const onlineSettings =
    options.onlinePaymentDiscountSettings ??
    (await fetchOnlinePaymentDiscountSettings());
  const onlineDiscount = resolveOnlinePaymentDiscountParams(
    orderData.payment_method,
    onlineSettings
  );
  const freeShippingPromo =
    options.freeShippingPromo ??
    orderQualifiesForFreeShippingPromo(items ?? [], customBoxes, new Date());
  const totals = computeOrderTotals({
    productSubtotal: subtotal,
    couponCode: orderData.campaign_code,
    isCod: isCOD,
    paymentMethod: orderData.payment_method,
    onlinePaymentDiscount: onlineDiscount,
    freeShippingPromo,
  });

  const discountAmount = totals.discountAmount;
  const total_price = totals.total;

  // Insert order - write email to both email and customer_email for backward compatibility
  const customerEmail = orderData.email || null;
  // Set status based on payment method (order status - separate from payment_status)
  const orderStatus = orderData.payment_method === 'iyzico' ? 'pending_payment' : 'yeni';
  
  // Set payment_status based on payment method
  // COD (kapida or cod) -> awaiting_payment
  // iyzico -> awaiting_payment (PostgREST .neq('paid') NULL sorununa ek olarak açık durum)
  // havale -> null (ödeme bildirimi sonrası güncellenir)
  const paymentStatus =
    isCOD || orderData.payment_method === 'iyzico' ? 'awaiting_payment' : null;
  
  // Set shipping_payment_type for COD orders
  // Frontend'den gelen değeri kullan; yoksa COD için "card" varsayılanı
  let shippingPaymentType: "cash" | "card" | null = null;
  if (isCOD) {
    if (orderData.shipping_payment_type === "cash" || orderData.shipping_payment_type === "card") {
      shippingPaymentType = orderData.shipping_payment_type;
    } else {
      // Fallback: COD sipariş ama frontend değeri yok/bozuksa, kart varsayılanı kullan
      shippingPaymentType = "card";
    }
  }

  // Debug: log final values before inserting order
  console.log("[orders-insert]", {
    payment_method: orderData.payment_method,
    orderData_shipping_payment_type: orderData.shipping_payment_type ?? null,
    computed_shippingPaymentType: shippingPaymentType,
  });
  
  const shippingFeeColumnReady = await isOrderShippingFeeColumnReady(supabase);
  const userIdColumnReady = await isOrderUserIdColumnReady(supabase);
  const orderInsertRow: Record<string, unknown> = {
    customer_name: orderData.customer_name,
    phone: orderData.phone,
    email: customerEmail,
    customer_email: customerEmail,
    address: orderData.address,
    city: orderData.city,
    district: orderData.district,
    note: orderData.note || null,
    payment_method: orderData.payment_method,
    status: orderStatus,
    payment_status: paymentStatus,
    shipping_payment_type: shippingPaymentType,
    total_price: total_price,
    campaign_code: totals.normalizedCoupon,
    discount_amount: discountAmount,
    online_payment_discount_amount: totals.onlinePaymentDiscountAmount,
    online_payment_discount_percent:
      totals.onlinePaymentDiscountPercent > 0 ? totals.onlinePaymentDiscountPercent : null,
    invoice_type: orderData.invoice_type || 'individual',
    invoice_company_name: orderData.invoice_company_name || null,
    invoice_tax_number: orderData.invoice_tax_number || null,
    invoice_tax_office: orderData.invoice_tax_office || null,
  };

  const pricingTags = [
    freeShippingPromo ? FREE_SHIPPING_PROMO_TAG : null,
    basketDiscountTag(totals.basketDiscountAmount),
  ].filter(Boolean);
  if (pricingTags.length > 0) {
    orderInsertRow.notes = pricingTags.join(';');
  }

  if (shippingFeeColumnReady) {
    orderInsertRow.shipping_fee = normalizeCustomerShippingFeeSnapshot(totals.shippingFee);
  }

  if (userIdColumnReady && linkedUserId) {
    orderInsertRow.user_id = linkedUserId;
  }

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert(orderInsertRow)
    .select('id, created_at')
    .single();

  if (orderError) {
    console.error('Supabase order insert error:', orderError);
    throw new Error(`Sipariş kaydedilirken hata oluştu: ${orderError.message}`);
  }

  if (!order || !order.id) {
    console.error('Order insert returned no data');
    throw new Error('Sipariş kaydedilirken hata oluştu: Sipariş ID alınamadı');
  }

  const orderId = order.id;

  // Insert order items
  const orderItemsPayload = orderItems.map((item) => ({
    order_id: orderId,
    product_id: item.product_id,
    quantity: item.quantity,
    unit_price: item.unit_price,
    price: item.lineTotal, // lineTotal is stored in price column
  }));

  let itemsError: { message: string } | null = null;
  if (orderItemsPayload.length > 0) {
    const insertResult = await supabase.from('order_items').insert(orderItemsPayload);
    itemsError = insertResult.error;
  }

  if (itemsError) {
    console.error('Supabase order_items insert error:', itemsError);
    try {
      await supabase.from('orders').delete().eq('id', orderId);
    } catch (cleanupErr) {
      console.error('Unexpected error during order cleanup:', cleanupErr);
    }
    throw new Error(`Sipariş ürünleri kaydedilirken hata oluştu: ${itemsError.message}`);
  }

  try {
    if (orderItems.length > 0) {
      await deductProductStockForOrderItems(supabase, orderItems);
    }
    await persistCustomBoxesForOrder(orderId, customBoxes);
  } catch (persistError) {
    console.error('Order stock/box persist error:', persistError);
    try {
      if (orderItems.length > 0) {
        await restoreProductStockForOrderItems(
          supabase,
          orderItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity }))
        );
      }
      await supabase.from('order_items').delete().eq('order_id', orderId);
      await supabase.from('orders').delete().eq('id', orderId);
    } catch (cleanupErr) {
      console.error('Order rollback after persist failure:', cleanupErr);
    }
    throw persistError instanceof Error
      ? persistError
      : new Error('Sipariş stok veya kutu kaydı sırasında hata oluştu.');
  }

  const createdAt =
    order && typeof (order as { created_at?: string }).created_at === 'string'
      ? (order as { created_at: string }).created_at
      : new Date().toISOString();

  return {
    orderId,
    createdAt,
    totalPrice: total_price,
    totals,
  };
}


