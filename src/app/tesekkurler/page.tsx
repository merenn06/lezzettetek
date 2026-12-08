import type { ReactNode } from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import MetaPurchaseTracker from '@/components/analytics/MetaPurchaseTracker';
import GoogleAnalyticsPurchaseTracker from '@/components/analytics/GoogleAnalyticsPurchaseTracker';
import ThankYouOrderSummary from './ThankYouOrderSummary';
import ThankYouSensitiveQueryScrub from './ThankYouSensitiveQueryScrub';
import { fetchOrderPurchaseAnalyticsLines } from '@/lib/analytics/fetch-order-purchase-lines';
import {
  parseOrderTotalPrice,
  shouldSendBrowserPurchaseEvent,
} from '@/lib/analytics/order-purchase-eligibility';
import { isIyzicoPaidPriceManualReview } from '@/lib/payment/iyzico-manual-review';
import { fetchOrderIfViewTokenValid } from '@/lib/orders/verify-order-view-access';
import {
  ORDER_VIEW_COOKIE_NAME,
  parseOrderViewCookieValue,
} from '@/lib/orders/order-view-cookie';
import { verifyOrderViewAccessToken } from '@/lib/orders/order-access-token';
import { supabase } from '@/lib/supabaseClient';

type ThankYouPageProps = {
  searchParams: Promise<{ orderId?: string; payment_review?: string; access?: string }>;
};

async function resolveViewTokenForOrder(
  orderId: string,
  legacyAccess: string | undefined
): Promise<string | null> {
  const jar = await cookies();
  const fromCookie = parseOrderViewCookieValue(jar.get(ORDER_VIEW_COOKIE_NAME)?.value);
  if (fromCookie?.orderId === orderId) {
    return fromCookie.viewToken;
  }

  if (!legacyAccess?.trim() || !supabase) {
    return null;
  }

  const { data } = await supabase
    .from('orders')
    .select('created_at')
    .eq('id', orderId)
    .maybeSingle();
  if (!data?.created_at) return null;

  const createdAt = String(data.created_at);
  if (verifyOrderViewAccessToken(orderId, createdAt, legacyAccess)) {
    return legacyAccess.trim();
  }
  return null;
}

export default async function ThankYouPage({
  searchParams,
}: ThankYouPageProps) {
  const params = await searchParams;
  const orderId = params?.orderId?.trim();

  let purchaseTracker: ReactNode = null;
  let paymentManualReview = false;
  let viewToken: string | null = null;
  let orderForDisplay: Awaited<ReturnType<typeof fetchOrderIfViewTokenValid>> = null;

  if (orderId) {
    viewToken = await resolveViewTokenForOrder(orderId, params?.access);
    if (viewToken) {
      orderForDisplay = await fetchOrderIfViewTokenValid(orderId, viewToken);
    }
  }

  const canShowOrderDetails = Boolean(orderForDisplay);

  if (orderForDisplay && orderId && viewToken) {
    paymentManualReview =
      params?.payment_review === '1' ||
      isIyzicoPaidPriceManualReview(orderForDisplay);

    if (shouldSendBrowserPurchaseEvent(orderForDisplay)) {
      const analytics = await fetchOrderPurchaseAnalyticsLines(orderId);
      const totalPrice = parseOrderTotalPrice(orderForDisplay?.total_price);

      if (analytics && analytics.metaItems.length > 0 && totalPrice > 0) {
        purchaseTracker = (
          <>
            <MetaPurchaseTracker
              orderId={orderId}
              totalPrice={totalPrice}
              items={analytics.metaItems.map((item) => ({
                productId: item.product_id,
                quantity: item.quantity,
                unitPrice: Number(item.unit_price ?? 0),
              }))}
            />
            <GoogleAnalyticsPurchaseTracker
              orderId={orderId}
              totalPrice={totalPrice}
              items={analytics.ga4Items}
              financials={analytics.financials}
            />
          </>
        );
      }
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-green-50 to-white py-12">
      <ThankYouSensitiveQueryScrub />
      {purchaseTracker}
      <div className="max-w-6xl mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg
                className="w-12 h-12 text-green-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              {paymentManualReview ? 'Siparişiniz alındı' : 'Teşekkürler!'}
            </h1>

            {paymentManualReview ? (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-left text-sm text-amber-950">
                <p className="font-semibold">Ödeme tutarı doğrulanıyor</p>
                <p className="mt-2 leading-relaxed">
                  Bankanızdan ödeme alınmış olabilir; tutarları kontrol ediyoruz.
                  Ekibimiz kısa süre içinde sizinle iletişime geçecek. Lütfen aynı
                  sipariş için tekrar ödeme yapmayın.
                </p>
              </div>
            ) : (
              <p className="text-lg text-gray-600 mb-6">
                Siparişiniz başarıyla alındı. En kısa sürede sizinle iletişime geçeceğiz.
              </p>
            )}

            {canShowOrderDetails && orderId && (
              <div className="mb-8">
                <p className="text-sm text-gray-500 mb-2">Sipariş Numaranız:</p>
                <p className="text-xl font-mono font-semibold text-green-700 bg-green-50 px-4 py-2 rounded-lg inline-block">
                  {orderId}
                </p>
              </div>
            )}

            {canShowOrderDetails && orderId && viewToken ? (
              <ThankYouOrderSummary orderId={orderId} accessToken={viewToken} />
            ) : null}

            {!canShowOrderDetails && orderId && (
              <p className="mb-6 text-sm text-gray-500">
                Sipariş özeti güvenli oturum veya onay e-postanızdaki bağlantı ile
                görüntülenebilir.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
              <Link
                href="/urunlerimiz"
                className="px-8 py-4 bg-green-700 text-white rounded-xl font-semibold hover:bg-green-800 transition-colors shadow-md"
              >
                Alışverişe Devam Et
              </Link>
              <Link
                href="/"
                className="px-8 py-4 bg-white text-green-700 border-2 border-green-700 rounded-xl font-semibold hover:bg-green-50 transition-colors"
              >
                Ana Sayfaya Dön
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}