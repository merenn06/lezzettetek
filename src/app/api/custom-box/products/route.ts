import { NextResponse } from 'next/server';
import {
  fetchCustomBoxSettings,
  fetchCustomBoxStorefrontCatalogForStorefront,
} from '@/lib/custom-box/server';
import { isCustomBoxLocalPreview } from '@/lib/custom-box/preview';

export const dynamic = 'force-dynamic';

export async function GET() {
  const previewMode = isCustomBoxLocalPreview();
  try {
    const settings = await fetchCustomBoxSettings();
    if (!settings.isEnabled && !previewMode) {
      return NextResponse.json({
        success: true,
        enabled: false,
        jarProducts: [],
        freshArtichokeProducts: [],
        products: [],
        previewMode,
      });
    }
    const { jarProducts, freshArtichokeProducts } =
      await fetchCustomBoxStorefrontCatalogForStorefront();
    return NextResponse.json({
      success: true,
      enabled: settings.isEnabled || previewMode,
      jarProducts,
      freshArtichokeProducts,
      products: jarProducts,
      previewMode,
    });
  } catch (err) {
    console.error('[custom-box/products]', err);
    return NextResponse.json({
      success: true,
      enabled: previewMode,
      jarProducts: [],
      freshArtichokeProducts: [],
      products: [],
      previewMode,
    });
  }
}