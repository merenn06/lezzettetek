import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { retrieveCheckoutForm } from '@/lib/iyzico/checkout';
import { retrieveIyzicoPaymentDetail } from '@/lib/iyzico/payment-detail';
import type { IyzicoRetrieveResult } from '@/lib/iyzico/types';
import { restoreCustomBoxStockForCancelledOrder } from '@/lib/custom-box/restore-order-stock';
import { fetchOnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings';
import {
  computeIyzicoCheckoutTotals,
  iyzicoTotalMatchesStoredOrder,
} from '@/lib/payment/iyzico-order-total';
import { splitOrderItemsForIyzico } from '@/lib/payment/iyzico-basket';
import { createOrderViewAccessToken } from '@/lib/orders/order-access-token';
import { buildThankYouSessionExchangePath } from '@/lib/orders/order-view-url';
import {
  findOtherOrderWithIyzicoPaymentId,
  validateIyzicoPaymentBinding,
  validateIyzicoPaymentDetailBinding,
} from '@/lib/payment/iyzico-callback-guards';
import { fulfillIyzicoPaidOrder } from '@/lib/payment/iyzico-fulfill-paid-order';
import {
  IYZICO_NOT_PAID_PAYMENT_STATUS_OR,
  IYZICO_PAYABLE_CAPTURE_STATUSES,
  isOrderPayableForIyzicoCapture,
} from '@/lib/payment/iyzico-payable-order';

const sb = supabase!;

async function resolveThankYouRedirectPath(
  orderId: string,
  options?: { paymentReview?: boolean }
): Promise<string> {
  const { data } = await sb
    .from('orders')
    .select('created_at')
    .eq('id', orderId)
    .maybeSingle();
  const createdAt = data?.created_at ? String(data.created_at) : '';
  if (!createdAt) {
    return `/tesekkurler?orderId=${encodeURIComponent(orderId)}`;
  }
  const viewToken = createOrderViewAccessToken(orderId, createdAt);
  return buildThankYouSessionExchangePath(orderId, viewToken, {
    paymentReview: options?.paymentReview,
  });
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Gets the origin URL from request headers (proxy-aware)
 * Uses x-forwarded-proto + x-forwarded-host if available, otherwise req.nextUrl.origin
 */
function getOrigin(req: NextRequest): string {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  const forwardedHost = req.headers.get('x-forwarded-host');
  
  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  
  return req.nextUrl.origin;
}

/**
 * Creates a redirect response with 303 status code
 */
function createRedirect(req: NextRequest, path: string): NextResponse {
  const origin = getOrigin(req);
  const url = new URL(path, origin);
  return NextResponse.redirect(url, { status: 303 });
}

/**
 * Extracts token from POST form data (application/x-www-form-urlencoded)
 * Iyzico sends token in form data after 3DS authentication
 */
async function extractTokenFromForm(req: NextRequest): Promise<string | null> {
  try {
    const contentType = req.headers.get('content-type') || '';
    
    if (!contentType.includes('application/x-www-form-urlencoded')) {
      return null;
    }

    const formData = await req.formData();
    const token = formData.get('token') as string | null;
    
    if (token && typeof token === 'string' && token.trim().length > 0) {
      console.log('[iyzico-callback] ✅ Token found in form data');
      return token.trim();
    }

    // Log form data keys for debugging
    const formKeys = Array.from(formData.keys());
    console.log('[iyzico-callback] Form data keys:', formKeys);
    
    return null;
  } catch (error) {
    console.error('[iyzico-callback] Error reading form data:', error);
    return null;
  }
}

/**
 * Handles GET requests (user refresh or direct access)
 */
export async function GET(req: NextRequest): Promise<Response> {
  const orderId = req.nextUrl.searchParams.get('orderId');
  const redirectPath = orderId 
    ? `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent('missing_token')}`
    : '/odeme-basarisiz?reason=' + encodeURIComponent('missing_token');
  
  console.log('[iyzico-callback] GET request - redirecting to failure page');
  return createRedirect(req, redirectPath);
}

/**
 * Handles POST requests from Iyzico (3DS callback)
 */
export async function POST(req: NextRequest): Promise<Response> {
  try {
    console.log('[iyzico-callback] ========== CALLBACK RECEIVED ==========');
    console.log('[iyzico-callback] Method: POST');
    
    // Get orderId from query params
    const orderId = req.nextUrl.searchParams.get('orderId');
    if (!orderId) {
      console.error('[iyzico-callback] ❌ orderId bulunamadı in query params');
      return createRedirect(req, '/odeme-basarisiz?reason=' + encodeURIComponent('missing_order_id'));
    }

    console.log('[iyzico-callback] Order ID from query:', orderId);

    // Extract token from form data
    const token = await extractTokenFromForm(req);

    if (!token || typeof token !== 'string') {
      console.error('[iyzico-callback] ❌ Token bulunamadı in form data');
      return createRedirect(req, `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent('missing_token')}`);
    }

    console.log('[iyzico-callback] Token extracted:', token.substring(0, 20) + '...');

    // Retrieve payment result from iyzico
    console.log('[iyzico-callback] Retrieving checkout form from iyzico');
    let result: IyzicoRetrieveResult;
    
    try {
      result = await retrieveCheckoutForm(token);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Ödeme sorgulanamadı';
      console.error('[iyzico-callback] iyzico retrieve error:', errorMessage);
      return createRedirect(req, `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent(errorMessage)}`);
    }

    if (result.status !== 'success') {
      const errorMessage = result.errorMessage || 'Ödeme sorgulanamadı';
      console.error('[iyzico-callback] iyzico retrieve failed:', errorMessage);
      
      // Update order with failure status
      try {
        const { data: failedRows } = await sb
          .from('orders')
          .update({
            status: 'payment_failed',
            payment_provider: 'iyzico',
            payment_token: token,
            payment_status: 'failed',
            iyzico_payment_id: result.paymentId || null,
          })
          .eq('id', orderId)
          .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
          .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
          .select('id');
        if (failedRows?.length) {
          await restoreCustomBoxStockForCancelledOrder(orderId);
        }
      } catch (err) {
        console.error('[iyzico-callback] Order update error:', err);
      }

      return createRedirect(req, `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent(errorMessage)}`);
    }

    const paymentStatus = result.paymentStatus;
    const conversationId = result.conversationId;
    const paymentId = result.paymentId;
    const paidPrice = result.paidPrice;

    console.log('[iyzico-callback] Payment status:', paymentStatus);
    console.log('[iyzico-callback] Order ID (conversationId):', conversationId);
    console.log('[iyzico-callback] Payment ID:', paymentId);
    console.log('[iyzico-callback] Paid price:', paidPrice);

    const { data: orderForBinding } = await sb
      .from('orders')
      .select('payment_method, payment_token, status, payment_status')
      .eq('id', orderId)
      .maybeSingle();

    if (!orderForBinding || orderForBinding.payment_method !== 'iyzico') {
      console.error('[iyzico-callback] Order missing or not iyzico:', orderId);
      return createRedirect(
        req,
        `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent('Geçersiz sipariş')}`
      );
    }

    let binding = validateIyzicoPaymentBinding({
      orderId,
      callbackToken: token,
      storedPaymentToken: orderForBinding.payment_token,
      retrieve: {
        conversationId,
        basketId: result.basketId,
      },
    });

    if (
      !binding.ok &&
      binding.code === 'missing_order_binding' &&
      paymentId
    ) {
      try {
        const detail = await retrieveIyzicoPaymentDetail(paymentId, {
          conversationId: orderId,
          paymentConversationId: orderId,
        });
        if (detail.status === 'success' && detail.paymentId === paymentId) {
          const detailBinding = validateIyzicoPaymentDetailBinding({
            orderId,
            detail,
          });
          if (detailBinding.ok) {
            binding = validateIyzicoPaymentBinding({
              orderId,
              callbackToken: token,
              storedPaymentToken: orderForBinding.payment_token,
              retrieve: {
                conversationId: detail.conversationId ?? conversationId,
                basketId: detail.basketId ?? result.basketId,
                paymentConversationId: detail.paymentConversationId,
              },
            });
          }
        }
      } catch (detailErr) {
        console.error('[iyzico-callback] payment detail enrichment failed:', detailErr);
      }
    }

    if (!binding.ok) {
      console.error('[iyzico-callback] payment binding rejected:', binding);
      return createRedirect(
        req,
        `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent(binding.message)}`
      );
    }

    // Update order based on payment status
    if (paymentStatus === 'SUCCESS') {
      console.log(`[iyzico-callback] Payment successful for order ${orderId}`);

      const { data: existingOrder } = await sb
        .from('orders')
        .select('status, payment_status')
        .eq('id', orderId)
        .maybeSingle();

      if (
        existingOrder?.status === 'paid' ||
        existingOrder?.payment_status === 'paid'
      ) {
        return createRedirect(req, await resolveThankYouRedirectPath(orderId));
      }

      const { data: payableOrder } = await sb
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();

      const { data: payableItems } = await sb
        .from('order_items')
        .select('*')
        .eq('order_id', orderId);

      let paidAmountLooksValid = true;
      let expectedPayableTotal: number | null = null;
      if (paidPrice && payableOrder && payableItems?.length) {
        const { productSubtotal, boxSubtotal } = splitOrderItemsForIyzico(payableItems);
        const onlineSettings = await fetchOnlinePaymentDiscountSettings();
        expectedPayableTotal = computeIyzicoCheckoutTotals({
          productSubtotal,
          boxSubtotal,
          campaignCode: payableOrder.campaign_code,
          order: payableOrder,
          onlineSettings,
        }).total;
        const paidNum = parseFloat(String(paidPrice));
        paidAmountLooksValid = iyzicoTotalMatchesStoredOrder(paidNum, expectedPayableTotal);
        if (!paidAmountLooksValid) {
          console.error('[iyzico-callback] Paid price mismatch vs server recompute', {
            orderId,
            paidPrice: paidNum,
            expected: expectedPayableTotal,
            storedTotal: payableOrder.total_price,
          });
        } else if (!iyzicoTotalMatchesStoredOrder(Number(payableOrder.total_price), expectedPayableTotal)) {
          console.warn('[iyzico-callback] Stored order.total_price differs from recompute; paid matches recompute', {
            orderId,
            storedTotal: payableOrder.total_price,
            expected: expectedPayableTotal,
          });
        }
      }

      if (paymentId) {
        const otherOrderId = await findOtherOrderWithIyzicoPaymentId(
          sb,
          paymentId,
          orderId
        );
        if (otherOrderId) {
          console.error('[iyzico-callback] paymentId already linked to another order', {
            paymentId,
            otherOrderId,
            orderId,
          });
          return createRedirect(
            req,
            `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent('Ödeme kaydı başka siparişe bağlı')}`
          );
        }
      }

      if (paidPrice && payableOrder && payableItems?.length && !paidAmountLooksValid) {
        const paidNum = parseFloat(String(paidPrice));
        try {
          await sb
            .from('orders')
            .update({
              payment_provider: 'iyzico',
              payment_token: token,
              iyzico_payment_id: paymentId || null,
              payment_status: 'awaiting_payment',
              status: 'pending_payment',
              payment_error_message: `paid_price_mismatch:paid=${paidNum}:expected=${expectedPayableTotal ?? 'n/a'}`,
            })
            .eq('id', orderId)
            .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
            .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR);
        } catch (mismatchErr) {
          console.error('[iyzico-callback] mismatch handling failed', mismatchErr);
        }
        return createRedirect(
          req,
          await resolveThankYouRedirectPath(orderId, { paymentReview: true })
        );
      }

      const updateData: Record<string, unknown> = {
        status: 'paid',
        payment_provider: 'iyzico',
        payment_token: token,
        payment_status: 'paid',
        paid_at: new Date().toISOString(),
        iyzico_payment_id: paymentId || null,
      };

      if (paidPrice && paidAmountLooksValid) {
        updateData.total_price = parseFloat(String(paidPrice));
      }

      const { data: paidRows, error: updateError } = await sb
        .from('orders')
        .update(updateData)
        .eq('id', orderId)
        .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
        .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
        .select('id');

      if (updateError) {
        console.error('[iyzico-callback] Order update error:', updateError);
        return createRedirect(req, await resolveThankYouRedirectPath(orderId));
      }

      if (!paidRows?.length) {
        const { data: again } = await sb
          .from('orders')
          .select('status, payment_status')
          .eq('id', orderId)
          .maybeSingle();
        if (again?.status === 'paid' || again?.payment_status === 'paid') {
          return createRedirect(req, await resolveThankYouRedirectPath(orderId));
        }
        console.warn(`[iyzico-callback] SUCCESS but order ${orderId} not in payable state`, {
          status: again?.status,
          payment_status: again?.payment_status,
          payableByRule: again ? isOrderPayableForIyzicoCapture(again) : false,
        });
        return createRedirect(req, `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent('Sipariş durumu ödeme için uygun değil')}`);
      }

      console.log(`[iyzico-callback] Order ${orderId} updated successfully as paid`);

      const fulfill = await fulfillIyzicoPaidOrder(sb, orderId, {
        measurementRequestHost:
          req.headers.get('x-forwarded-host') || req.headers.get('host') || undefined,
      });
      if (!fulfill.ok) {
        console.warn('[iyzico-callback] fulfillment partial failure', fulfill.steps);
      }

      return createRedirect(req, await resolveThankYouRedirectPath(orderId));
    } else {
      // Payment failed
      const failureMessage = result.errorMessage || `Ödeme başarısız: ${paymentStatus}`;
      console.log(`[iyzico-callback] Payment failed for order ${orderId}, status: ${paymentStatus}`);
      
      const updateData: any = {
        status: 'payment_failed',
        payment_provider: 'iyzico',
        payment_token: token,
        payment_status: 'failed',
        iyzico_payment_id: paymentId || null,
      };

      // Store error message if we have a column for it
      if (result.errorMessage) {
        updateData.payment_error_message = result.errorMessage;
      }
      if (result.errorCode) {
        updateData.payment_error_code = result.errorCode;
      }

      try {
        const { data: failedRows } = await sb
          .from('orders')
          .update(updateData)
          .eq('id', orderId)
          .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
          .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
          .select('id');
        if (failedRows?.length) {
          await restoreCustomBoxStockForCancelledOrder(orderId);
        }
      } catch (err) {
        console.error('[iyzico-callback] Order update error:', err);
      }

      console.log(`[iyzico-callback] Order ${orderId} updated as payment_failed`);
      return createRedirect(req, `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent(failureMessage)}`);
    }
  } catch (error) {
    console.error('[iyzico-callback] Callback error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error('[iyzico-callback] Error stack:', errorStack);
    
    // Try to get orderId from query params for redirect
    const orderId = req.nextUrl.searchParams.get('orderId');
    const redirectPath = orderId
      ? `/odeme-basarisiz?orderId=${encodeURIComponent(orderId)}&reason=${encodeURIComponent(errorMessage)}`
      : `/odeme-basarisiz?reason=${encodeURIComponent(errorMessage)}`;
    
    return createRedirect(req, redirectPath);
  }
}
