import type { Campaign995PackageView } from '@/types/campaign995-package';

/** 995 TL kampanyası sona erdi. Paket ve sipariş kayıtları silinmez. */
export async function fetchCampaign995Packages(): Promise<Campaign995PackageView[]> {
  return [];
}

export async function fetchCampaign995PackageBySlug(
  _slug: string
): Promise<Campaign995PackageView | null> {
  return null;
}

export function getPackagesBySection(
  packages: Campaign995PackageView[],
  section: Campaign995PackageView['section']
): Campaign995PackageView[] {
  return packages.filter((pkg) => pkg.section === section);
}
