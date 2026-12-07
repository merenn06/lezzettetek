import StoreAdvantageStrip from '@/components/urunlerimiz/StoreAdvantageStrip';
import RetailPartnersStrip from '@/components/urunlerimiz/RetailPartnersStrip';
import HomePremiumBanner from '@/components/home/HomePremiumBanner';
import HomeCategoryExplore from '@/components/home/HomeCategoryExplore';
import HomeCampaignShowcase from '@/components/home/HomeCampaignShowcase';
import HomeFeaturedProducts from '@/components/home/HomeFeaturedProducts';
import HomeCustomBoxTeaser from '@/components/home/HomeCustomBoxTeaser';
import HomeBrandStory from '@/components/home/HomeBrandStory';
import { fetchHomeCatalogData } from '@/lib/home/fetch-home-catalog';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const catalog = await fetchHomeCatalogData();

  return (
    <div className="w-full overflow-x-hidden bg-white">
      <HomePremiumBanner />
      <StoreAdvantageStrip />

      <div className="mx-auto max-w-[1440px] px-4 md:px-6 lg:px-8">
        <HomeCategoryExplore categories={catalog.categories} />
        <HomeCampaignShowcase packages={catalog.campaignPackages} />
        <HomeFeaturedProducts products={catalog.featuredProducts} />
        <HomeCustomBoxTeaser enabled={catalog.customBoxEnabled} sizes={catalog.customBoxSizes} />
        <RetailPartnersStrip title="Bizi Tercih Eden Marketler" />
        <HomeBrandStory />
      </div>
    </div>
  );
}