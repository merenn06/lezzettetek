import Link from 'next/link';
import {
  ADMIN_ORDERS_PAGE_SIZE,
  fetchAdminOrdersPage,
  getAdminOrderListAttribution,
  type AdminOrderListRow,
} from '@/lib/admin/fetch-admin-orders-page';
import { getAdminOrderSourceListLabel } from '@/lib/attribution/admin-list-label';
import type { OrderSourceChannel } from '@/lib/attribution/channels';
import OrderSourceFilter from './OrderSourceFilter';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(price: number): string {
  return price.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getStatusBadge(status: string): { label: string; className: string } {
  const statusMap: Record<string, { label: string; className: string }> = {
    yeni: { label: 'Yeni', className: 'bg-blue-100 text-blue-800' },
    'hazırlanıyor': { label: 'Hazırlanıyor', className: 'bg-yellow-100 text-yellow-800' },
    hazirlaniyor: { label: 'Hazırlanıyor', className: 'bg-yellow-100 text-yellow-800' },
    kargoda: { label: 'Kargoda', className: 'bg-purple-100 text-purple-800' },
    kargoya_verildi: { label: 'Kargoya Verildi', className: 'bg-purple-100 text-purple-800' },
    tamamlandı: { label: 'Tamamlandı', className: 'bg-green-100 text-green-800' },
    tamamlandi: { label: 'Tamamlandı', className: 'bg-green-100 text-green-800' },
    iptal: { label: 'İptal', className: 'bg-red-100 text-red-800' },
    payment_failed: { label: 'Ödeme Başarısız', className: 'bg-red-100 text-red-800' },
  };

  return statusMap[status] || { label: status, className: 'bg-gray-100 text-gray-800' };
}

function getPaymentMethodLabel(method: string, shippingPaymentType?: 'cash' | 'card' | null): string {
  if (method === 'iyzico') return 'Online Kart';
  if (method === 'kapida' || method === 'cod') {
    return shippingPaymentType === 'cash' ? 'Kapıda Nakit' : 'Kapıda Kart';
  }
  if (method === 'havale') return 'Havale';
  return method;
}

function pageHref(page: number, channel: string): string {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', String(page));
  if (channel) params.set('channel', channel);
  const q = params.toString();
  return q ? `/admin/siparisler?${q}` : '/admin/siparisler';
}

const CHANNEL_VALUES = new Set<string>([
  'google_ads',
  'meta_ads',
  'organic_google',
  'organic_social',
  'whatsapp',
  'other_paid',
  'referral',
  'direct',
  'unknown',
]);

type AdminSiparislerPageProps = {
  searchParams: Promise<{ page?: string; channel?: string }>;
};

export default async function AdminSiparislerPage({ searchParams }: AdminSiparislerPageProps) {
  const params = await searchParams;
  const rawPage = parseInt(String(params.page ?? '1'), 10);
  const requestedPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const rawChannel = String(params.channel ?? '').trim();
  const channelFilter = CHANNEL_VALUES.has(rawChannel)
    ? (rawChannel as OrderSourceChannel)
    : '';

  let orders: AdminOrderListRow[] = [];
  let error: string | null = null;
  let page = 1;
  let totalPages = 1;
  let totalCount = 0;

  try {
    const result = await fetchAdminOrdersPage({
      page: requestedPage,
      channelFilter,
    });
    orders = result.orders;
    page = result.page;
    totalPages = result.totalPages;
    totalCount = result.totalCount;
  } catch (err) {
    error = err instanceof Error ? err.message : 'Bilinmeyen bir hata oluştu.';
  }

  const prevHref = page > 1 ? pageHref(page - 1, channelFilter) : null;
  const nextHref = page < totalPages ? pageHref(page + 1, channelFilter) : null;
  const fromRow = totalCount === 0 ? 0 : (page - 1) * ADMIN_ORDERS_PAGE_SIZE + 1;
  const toRow = Math.min(page * ADMIN_ORDERS_PAGE_SIZE, totalCount);

  return (
    <main className="min-h-screen bg-gradient-to-b from-green-50 to-white py-12">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-4xl font-bold text-gray-900 mb-8">Sipariş Yönetimi</h1>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
            <p className="font-semibold">Hata</p>
            <p>{error}</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Sipariş Listesi</h2>
            <OrderSourceFilter currentChannel={channelFilter} page={page} />

            {orders.length === 0 ? (
              <div className="text-center py-8 text-gray-600">Kayıt bulunamadı.</div>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  Toplam {totalCount.toLocaleString('tr-TR')} sipariş — {fromRow}–{toRow} arası
                  {' · '}
                  Sayfa {page} / {totalPages}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Tarih</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Müşteri</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Sipariş kaynağı</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Telefon</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">İl/İlçe</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Ödeme</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Durum</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Toplam</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700">Detay</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const statusBadge = getStatusBadge(order.status);
                        const attr = getAdminOrderListAttribution(order);
                        const sourceLabel = getAdminOrderSourceListLabel(attr);
                        return (
                          <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4 text-gray-700 text-sm">
                              {formatDate(order.created_at)}
                            </td>
                            <td className="py-3 px-4 font-medium text-gray-900">
                              {order.customer_name}
                            </td>
                            <td className="py-3 px-4 text-gray-700 text-sm">{sourceLabel}</td>
                            <td className="py-3 px-4 text-gray-700">{order.phone}</td>
                            <td className="py-3 px-4 text-gray-700">
                              {order.city} / {order.district}
                            </td>
                            <td className="py-3 px-4 text-gray-700">
                              {getPaymentMethodLabel(
                                order.payment_method,
                                order.shipping_payment_type as 'cash' | 'card' | null
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-1 rounded text-xs font-semibold ${statusBadge.className}`}
                              >
                                {statusBadge.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-semibold text-gray-900">
                              {formatPrice(order.total_price)} ₺
                            </td>
                            <td className="py-3 px-4">
                              <Link
                                href={`/admin/siparisler/${order.id}`}
                                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors inline-block"
                              >
                                Detay
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4">
                  <div className="text-sm text-gray-600">Sayfa başına {ADMIN_ORDERS_PAGE_SIZE} sipariş</div>
                  <div className="flex gap-2">
                    {prevHref ? (
                      <Link
                        href={prevHref}
                        className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
                      >
                        ← Önceki
                      </Link>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-400 cursor-not-allowed">
                        ← Önceki
                      </span>
                    )}
                    {nextHref ? (
                      <Link
                        href={nextHref}
                        className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
                      >
                        Sonraki →
                      </Link>
                    ) : (
                      <span className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-400 cursor-not-allowed">
                        Sonraki →
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}