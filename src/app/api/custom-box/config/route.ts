import { NextResponse } from 'next/server';
import { fetchCustomBoxSettings } from '@/lib/custom-box/server';
import { isCustomBoxLocalPreview } from '@/lib/custom-box/preview';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const previewMode = isCustomBoxLocalPreview();
    const settings = await fetchCustomBoxSettings();
    if (!settings.isEnabled) {
      return NextResponse.json({ success: true, enabled: false, sizes: [], previewMode });
    }
    const sizes = settings.sizes.filter((s) => s.isEnabled);
    return NextResponse.json({ success: true, enabled: true, sizes, previewMode });
  } catch (err) {
    console.error('[custom-box/config]', err);
    return NextResponse.json({
      success: true,
      enabled: false,
      sizes: [],
      previewMode: isCustomBoxLocalPreview(),
    });
  }
}