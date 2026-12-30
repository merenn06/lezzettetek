import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { getIyzipayClient, createCheckoutForm, formatIyzicoDate } from '@/lib/iyzico/client';
import type { IyzicoBasketItem, IyzicoCheckoutFormRequest } from '@/lib/iyzico/types';
import { fetchOnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings.server';
import { authorizeIyzicoPaymentInitialize } from '@/lib/payment/order-payment-access';
import { getAuthenticatedAdmin } from '@/lib/auth/require-admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isOnlinePaymentDiscountLocalPreview } from '@/lib/payment/online-discount-preview';
import {
  computeIyzicoCheckoutTotals,
  iyzicoTotalMatchesStoredOrder,
} from '@/lib/payment/iyzico-order-total';
import { isCustomBoxOrderItem, splitOrderItemsForIyzico } from '@/lib/payment/iyzico-basket';
import { buildIyzicoCheckoutBasket } from '@/lib/payment/iyzico-checkout-basket';
import {
  IYZICO_NOT_PAID_PAYMENT_STATUS_OR,
  IYZICO_PAYABLE_CAPTURE_STATUSES,
} from '@/lib/payment/iyzico-payable-order';
import {
  iyzicoFailureCustomerMessage,
  recordIyzicoInitializeFailure,
  type IyzicoFailure,
} from '@/lib/payment/iyzico-initialize-failure';
import {
  ONLINE_PAYMENT_EMAIL_ERROR_CODE,
  validateOnlinePaymentEmail,
} from '@/lib/payment/online-payment-email';
import { restoreCustomBoxStockForCancelledOrder } from '@/lib/custom-box/restore-order-stock';

const sb = supabase!;

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest): Promise<Response> {
  // Yetki kontrolünden sonra atanır; öncesindeki hatalar siparişi değiştirmez.
  let recordFailure: ((failure: IyzicoFailure) => Promise<void>) | null = null;

  try {
    if (isOnlinePaymentDiscountLocalPreview()) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Online ödeme indirimi önizleme modunda tahsilat başlatılamaz.',
        },
        { status: 403 }
      );
    }

    console.log('[iyzico-initialize] Payment initialization request received');
    const body = await req.json();
    const orderId = body?.orderId;
    const paymentAccessToken =
      typeof body?.paymentAccessToken === 'string'
        ? body.paymentAccessToken
        : typeof body?.payment_access_token === 'string'
          ? body.payment_access_token
          : null;

    if (!orderId || typeof orderId !== 'string') {
      console.error('[iyzico-initialize] Invalid orderId:', orderId);
      return NextResponse.json(
        { ok: false, error: 'orderId gereklidir ve string olmalıdır.' },
        { status: 400 }
      );
    }

    console.log('[iyzico-initialize] Processing order:', orderId);

    if (!supabase) {
      console.error('[iyzico-initialize] Supabase bağlantısı kurulamadı');
      return NextResponse.json(
        { ok: false, error: 'Supabase bağlantısı kurulamadı.' },
        { status: 500 }
      );
    }

    console.log('[iyzico-initialize] Fetching order from database');
    const { data: order, error: orderError } = await sb
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('[iyzico-initialize] Order fetch error:', orderError);
      return NextResponse.json(
        { ok: false, error: 'Sipariş bulunamadı.' },
        { status: 404 }
      );
    }

    console.log('[iyzico-initialize] Order found:', order.id, 'Total price:', order.total_price);

    const [admin, supabaseAuth] = await Promise.all([
      getAuthenticatedAdmin(),
      createSupabaseServerClient(),
    ]);
    const {
      data: { user },
    } = await supabaseAuth.auth.getUser();

    const paymentAuth = authorizeIyzicoPaymentInitialize({
      order: {
        id: String(order.id),
        created_at: String(order.created_at),
        payment_method: order.payment_method,
        status: order.status,
        user_id: order.user_id ?? null,
      },
      paymentAccessToken,
      admin,
      userId: user?.id ?? null,
    });

    if (!paymentAuth.allowed) {
      return NextResponse.json(
        { ok: false, error: paymentAuth.error },
        { status: paymentAuth.httpStatus }
      );
    }

    recordFailure = async (failure) => {
      try {
        if (await recordIyzicoInitializeFailure(sb, order, failure)) {
          await restoreCustomBoxStockForCancelledOrder(String(order.id));
        }
      } catch (recordErr) {
        console.error('[iyzico-initialize] Başarısız ödeme kaydı hatası:', recordErr);
      }
    };

    const buyerEmail = validateOnlinePaymentEmail(order.email || order.customer_email);
    if (!buyerEmail.ok) {
      await recordFailure({ code: ONLINE_PAYMENT_EMAIL_ERROR_CODE, message: buyerEmail.error });
      return NextResponse.json(
        { ok: false, code: ONLINE_PAYMENT_EMAIL_ERROR_CODE, error: buyerEmail.error },
        { status: 400 }
      );
    }

    const { data: orderItems, error: itemsError } = await sb
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    if (itemsError || !orderItems || orderItems.length === 0) {
      console.error('[iyzico-initialize] Order items fetch error:', itemsError);
      return NextResponse.json(
        { ok: false, error: 'Sipariş ürünleri bulunamadı.' },
        { status: 404 }
      );
    }

    console.log('[iyzico-initialize] Order items found:', orderItems.length);

    const { productSubtotal, boxSubtotal } = splitOrderItemsForIyzico(orderItems);
    const subtotal = productSubtotal + boxSubtotal;

    const retailProductIds = orderItems
      .filter((item) => !isCustomBoxOrderItem(item))
      .map((item) => String(item.product_id || ''))
      .filter(Boolean);
    const boxIds = orderItems
      .filter((item) => isCustomBoxOrderItem(item))
      .map((item) => String(item.order_custom_box_id || ''))
      .filter(Boolean);

    const productNameMap = new Map<string, string>();
    if (retailProductIds.length > 0) {
      const { data: products } = await sb
        .from('products')
        .select('id, name')
        .in('id', retailProductIds);
      for (const p of products ?? []) {
        productNameMap.set(String(p.id), String(p.name));
      }
    }

    const boxLabelMap = new Map<string, string>();
    if (boxIds.length > 0) {
      const { data: boxes } = await sb
        .from('order_custom_boxes')
        .select('id, label')
        .in('id', boxIds);
      for (const b of boxes ?? []) {
        boxLabelMap.set(String(b.id), String(b.label));
      }
    }
    
    const clientAcknowledgedTotal =
      typeof body?.clientAcknowledgedTotal === 'number'
        ? body.clientAcknowledgedTotal
        : typeof body?.client_acknowledged_total === 'number'
          ? body.client_acknowledged_total
          : null;

    const onlineSettings = await fetchOnlinePaymentDiscountSettings();
    const totals = computeIyzicoCheckoutTotals({
      productSubtotal,
      boxSubtotal,
      campaignCode: order.campaign_code,
      order,
      onlineSettings,
    });

    const storedTotal = Number(order.total_price);
    if (!Number.isFinite(storedTotal) || storedTotal <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Sipariş tutarı geçersiz.' },
        { status: 400 }
      );
    }

    if (!iyzicoTotalMatchesStoredOrder(storedTotal, totals.total)) {
      console.warn('[iyzico-initialize] Order total mismatch — ödeme başlatılmıyor', {
        stored: storedTotal,
        computed: totals.total,
        orderId,
      });
      return NextResponse.json(
        {
          ok: false,
          code: 'ORDER_TOTAL_CHANGED',
          error:
            'Sipariş tutarı güncellendi. Lütfen ödeme adımını yenileyip güncel tutarı onaylayın.',
          serverTotal: totals.total,
          storedTotal,
        },
        { status: 409 }
      );
    }

    if (
      clientAcknowledgedTotal != null &&
      Number.isFinite(clientAcknowledgedTotal) &&
      !iyzicoTotalMatchesStoredOrder(clientAcknowledgedTotal, storedTotal)
    ) {
      return NextResponse.json(
        {
          ok: false,
          code: 'CLIENT_TOTAL_MISMATCH',
          error:
            'Onayladığınız tutar ile sipariş tutarı uyuşmuyor. Güncel tutarı kontrol edip tekrar deneyin.',
          serverTotal: storedTotal,
          clientTotal: clientAcknowledgedTotal,
        },
        { status: 409 }
      );
    }

    const payableTotal = storedTotal;

    console.log('[iyzico-initialize] Price calculation - Subtotal:', subtotal, 'Shipping:', totals.shippingFee, 'Online disc:', totals.onlinePaymentDiscountAmount, 'Total:', payableTotal);

    // Build callback URL dynamically from request headers
    // For reverse proxy (prod): use x-forwarded-proto and x-forwarded-host
    // For local: use host header
    const forwardedProto = req.headers.get('x-forwarded-proto');
    const forwardedHost = req.headers.get('x-forwarded-host');
    const host = req.headers.get('host');
    
    let origin: string;
    
    if (forwardedHost) {
      // Reverse proxy (production)
      const proto = forwardedProto || 'https';
      origin = `${proto}://${forwardedHost}`;
    } else if (host) {
      // Local development
      const proto = forwardedProto || 'http';
      origin = `${proto}://${host}`;
    } else {
      // Fallback to Next.js URL origin
      origin = req.nextUrl.origin;
    }
    
    const callbackUrl = `${origin}/api/payment/iyzico/callback?orderId=${order.id}`;
    
    console.log('[iyzico-initialize] Callback URL:', callbackUrl);

    const phoneRaw = String(order.phone || '').replace(/\D/g, '');
    const gsmNumber = phoneRaw
      ? (phoneRaw.startsWith('90') ? `+${phoneRaw}` : `+90${phoneRaw}`)
      : '+905350000000';

    const customerName = String(order.customer_name || 'Müşteri');
    const surname = customerName.split(' ').slice(-1)[0] || customerName;

    // Format dates for iyzico: YYYY-MM-DD HH:mm:ss
    const registrationDate = formatIyzicoDate(order.created_at || Date.now());
    const lastLoginDate = formatIyzicoDate(new Date());

    console.log('[iyzico-initialize] registrationDate formatted:', registrationDate);
    console.log('[iyzico-initialize] lastLoginDate formatted:', lastLoginDate);

    const buyer = {
      id: String(order.id).substring(0, 50),
      name: customerName,
      surname,
      gsmNumber,
      email: buyerEmail.email,
      identityNumber: '11111111111',
      registrationAddress: order.address || '-',
      ip:
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        req.headers.get('x-real-ip') ||
        '85.34.78.112',
      city: order.city || 'Istanbul',
      country: 'Turkey',
      zipCode: order.postal_code || '34000',
      registrationDate,
      lastLoginDate,
    };

    const shippingAddress = {
      contactName: customerName,
      city: order.city || 'Istanbul',
      country: 'Turkey',
      address: order.address || '-',
      zipCode: order.postal_code || '34000',
    };

    const billingAddress = {
      contactName: customerName,
      city: order.city || 'Istanbul',
      country: 'Turkey',
      address: order.address || '-',
      zipCode: order.postal_code || '34000',
    };

    let basketBuild: ReturnType<typeof buildIyzicoCheckoutBasket>;
    try {
      basketBuild = buildIyzicoCheckoutBasket({
        orderItems,
        productNames: productNameMap,
        boxLabels: boxLabelMap,
        totals,
        payableTotal,
      });
    } catch (basketErr) {
      console.error('[iyzico-initialize] Basket build error', basketErr);
      await recordFailure({
        message: basketErr instanceof Error ? basketErr.message : 'Ödeme sepeti oluşturulamadı.',
      });
      return NextResponse.json(
        {
          ok: false,
          error:
            basketErr instanceof Error
              ? basketErr.message
              : 'Ödeme sepeti oluşturulamadı.',
        },
        { status: 500 }
      );
    }
    const basketItems: IyzicoBasketItem[] = basketBuild.basketItems;

    console.log('[iyzico-initialize] Creating iyzico client');
    const iyzipay = getIyzipayClient();

    const request: IyzicoCheckoutFormRequest = {
      locale: 'tr',
      conversationId: orderId, // orderId burada kalacak
      price: basketBuild.price,
      paidPrice: basketBuild.paidPrice,
      currency: 'TRY',
      basketId: orderId,
      paymentGroup: 'PRODUCT',
      callbackUrl,
      enabledInstallments: [1, 2, 3, 6, 9, 12],
      buyer,
      shippingAddress,
      billingAddress,
      basketItems,
    };

    console.log('[iyzico-initialize] Sending request to iyzico, basket items:', basketItems.length);
    console.log('[iyzico-initialize] Request details:', {
      locale: request.locale,
      conversationId: request.conversationId,
      price: request.price,
      paidPrice: request.paidPrice,
      currency: request.currency,
      basketId: request.basketId,
      callbackUrl: request.callbackUrl,
      buyerId: request.buyer.id,
      basketItemsCount: request.basketItems.length,
    });
    const result = await createCheckoutForm(iyzipay, request);

    if (!result || result.status !== 'success' || !result.checkoutFormContent) {
      const errorMessage = result?.errorMessage || 'Ödeme formu oluşturulamadı';
      const errorCode = result?.errorCode;
      const customerMessage = iyzicoFailureCustomerMessage({
        code: errorCode,
        message: result?.errorMessage,
      });
      await recordFailure({ code: errorCode, message: errorMessage });
      
      // Check for credential mismatch error
      if (errorCode === '1001' || errorMessage.includes('api bilgileri bulunamadı')) {
        const baseUrl = (process.env.IYZI_BASE_URL || 'https://sandbox-api.iyzipay.com').trim();
        const isSandbox = baseUrl.includes('sandbox');
        
        console.error('[iyzico-initialize] ❌ API BİLGİLERİ BULUNADI HATASI!');
        console.error('[iyzico-initialize] Base URL:', baseUrl);
        console.error('[iyzico-initialize] Ortam:', isSandbox ? 'SANDBOX' : 'LIVE');
        console.error('[iyzico-initialize] ⚠️  UYARI: API key\'leriniz ortam ile uyumlu olmayabilir!');
        console.error('[iyzico-initialize] ⚠️  Sandbox ortamı kullanıyorsanız SANDBOX API key\'leri kullanmalısınız.');
        console.error('[iyzico-initialize] ⚠️  Live ortamı kullanıyorsanız PRODUCTION API key\'leri kullanmalısınız.');
        console.error('[iyzico-initialize] Full result:', JSON.stringify(result));
        
        return NextResponse.json(
          { 
            ok: false, 
            error: customerMessage,
            errorCode,
          },
          { status: 500 }
        );
      }
      
      console.error('[iyzico-initialize] iyzico initialize failed:', errorMessage, 'Full result:', JSON.stringify(result));
      return NextResponse.json(
        { ok: false, error: customerMessage, errorCode },
        { status: 502 }
      );
    }

    console.log('[iyzico-initialize] Payment form created successfully, token:', result.token?.substring(0, 20) + '...');

    if (result.token) {
      const { error: tokenSaveError } = await sb
        .from('orders')
        .update({
          payment_provider: 'iyzico',
          payment_token: result.token,
        })
        .eq('id', orderId)
        .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
        .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR);

      if (tokenSaveError) {
        console.error('[iyzico-initialize] payment_token kaydı başarısız:', tokenSaveError);
        await recordFailure({ message: 'Ödeme oturumu siparişe bağlanamadı.' });
        return NextResponse.json(
          { ok: false, error: 'Ödeme oturumu siparişe bağlanamadı.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        token: result.token,
        checkoutFormContent: result.checkoutFormContent,
        paymentPageUrl: result.paymentPageUrl,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('[iyzico-initialize] Initialize payment error:', error);
    const errorStack = error?.stack || undefined;
    console.error('[iyzico-initialize] Error stack:', errorStack);
    await recordFailure?.({ message: error?.message || 'Bilinmeyen bir hata oluştu.' });
    return NextResponse.json(
      { ok: false, error: iyzicoFailureCustomerMessage({}) },
      { status: 500 }
    );
  }
}
