import { NextResponse } from 'next/server';
import type { CustomBoxOrderPayload } from '@/types/custom-box';
import { fetchCustomBoxSettings, fetchCustomBoxCatalogForStorefront, fetchCustomBoxStockMap } from '@/lib/custom-box/server';
import { resolveCustomBoxesFromPayload, assertClientBoxPricing } from '@/lib/custom-box/resolve-order';
import { isCustomBoxLocalPreview } from '@/lib/custom-box/preview';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (isCustomBoxLocalPreview()) {
    return NextResponse.json(
      {
        success: false,
        error: 'Önizleme modunda gerçek sipariş veya sepet kaydı yapılamaz.',
        previewMode: true,
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      box?: CustomBoxOrderPayload;
      clientFinalPrice?: number;
    };

    if (!body?.box?.sizeId || !Array.isArray(body.box.lines)) {
      return NextResponse.json({ success: false, error: 'Geçersiz kutu verisi.' }, { status: 400 });
    }

    const settings = await fetchCustomBoxSettings();
    if (!settings.isEnabled) {
      return NextResponse.json({ success: false, error: 'Kutu sistemi aktif değil.' }, { status: 403 });
    }

    const resolved = await resolveCustomBoxesFromPayload([body.box]);
    const serverBox = resolved[0];

    if (typeof body.clientFinalPrice === 'number') {
      assertClientBoxPricing(body.clientFinalPrice, serverBox);
    }

    return NextResponse.json({
      success: true,
      box: serverBox,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Doğrulama hatası' },
      { status: 400 }
    );
  }
}