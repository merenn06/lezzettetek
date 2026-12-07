import AdminCustomBoxManager from '@/components/admin/AdminCustomBoxManager';

export default function AdminKutuOlusturmaPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Kutu Oluşturma Yönetimi</h1>
      <p className="text-sm text-gray-600">
        Perakende ürün fiyatları değişmez; yalnızca kutu tek kavanoz fiyatları ve stok eşlemesi buradan
        yönetilir.
      </p>
      <AdminCustomBoxManager />
    </div>
  );
}