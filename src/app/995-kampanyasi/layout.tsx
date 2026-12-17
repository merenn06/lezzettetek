import FreeShippingAnnouncementBanner from '@/components/urunlerimiz/FreeShippingAnnouncementBanner';
import CampaignSupportWidget from './components/CampaignSupportWidget';

export default function Campaign995Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <FreeShippingAnnouncementBanner />
      {children}
      <CampaignSupportWidget />
    </>
  );
}
