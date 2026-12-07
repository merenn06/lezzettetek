import Link from "next/link";

export default async function AdminDashboardPage() {
  return (
    <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Admin Dashboard</h1>
        <p className="text-gray-700 mb-8">
          Admin paneline hoş geldiniz. Buradan siparişleri, ürünleri ve site ayarlarını
          yönetebilirsiniz.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/admin/siparisler"
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 cursor-pointer transition-all hover:shadow-md hover:border-green-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-green-50"
          >
            <h2 className="text-sm font-semibold text-gray-500 mb-1">Siparişler</h2>
            <p className="text-gray-900 font-medium mb-2">Sipariş Yönetimi</p>
            <p className="text-xs text-gray-500">
              Son gelen siparişleri görüntüleyin ve durumlarını güncelleyin.
            </p>
          </Link>

          <Link
            href="/admin/urunler"
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 cursor-pointer transition-all hover:shadow-md hover:border-green-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-green-50"
          >
            <h2 className="text-sm font-semibold text-gray-500 mb-1">Ürünler</h2>
            <p className="text-gray-900 font-medium mb-2">Ürün Yönetimi</p>
            <p className="text-xs text-gray-500">
              Yeni ürünler ekleyin, mevcut ürünleri düzenleyin veya kaldırın.
            </p>
          </Link>

          <Link
            href="/admin/kutu-olusturma"
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 cursor-pointer transition-all hover:shadow-md hover:border-green-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-green-50"
          >
            <h2 className="text-sm font-semibold text-gray-500 mb-1">Aile Kutusu</h2>
            <p className="text-gray-900 font-medium mb-2">Aile Kutusu Yönetimi</p>
            <p className="text-xs text-gray-500">
              Kutu katalog fiyatları, stok eşlemesi ve vitrin aç/kapa ayarları.
            </p>
          </Link>

          <Link
            href="/admin/online-odeme-indirimi"
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 cursor-pointer transition-all hover:shadow-md hover:border-green-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2 focus-visible:ring-offset-green-50"
          >
            <h2 className="text-sm font-semibold text-gray-500 mb-1">Ödeme</h2>
            <p className="text-gray-900 font-medium mb-2">Online Ödeme İndirimi</p>
            <p className="text-xs text-gray-500">
              Kartla ödeme indirim oranı ve canlıya alma ayarları.
            </p>
          </Link>
        </div>
      </div>
  );
}