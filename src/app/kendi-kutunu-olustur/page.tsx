import type { Metadata } from 'next';
import CustomBoxBuilderClient from './CustomBoxBuilderClient';

export const metadata: Metadata = {
  title: 'Kendi Lezzet Kutunu Oluştur | Tek Lezzet',
  description:
    'Sevdiğiniz kavanoz lezzetlerinden kendi kutunuzu oluşturun; 3, 6 veya 12 kavanoz seçenekleri ve kutu indirimi.',
};

export default async function KendiKutunuOlusturPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const params = await searchParams;
  const editBoxId = params.edit?.trim() || null;

  return (
    <div className="min-h-screen overflow-x-hidden bg-white pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-14">
      <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 pb-6 pt-6 md:px-6 md:pb-8 md:pt-8 lg:px-8">
        <CustomBoxBuilderClient editBoxId={editBoxId} />
      </div>
    </div>
  );
}