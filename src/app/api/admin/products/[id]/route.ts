import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { parseAdminMarketFields } from "@/lib/manav/admin-fields";
import { isMarketProduct, MARKET_SALES_CHANNEL } from "@/lib/manav/market-product";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const forbidden = await requireAdminApi();
    if (forbidden) return forbidden;

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    const resolvedParams = await context.params;
    const { id } = resolvedParams;

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Ürün bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, product: data },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("API /admin/products/[id] GET hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const forbidden = await requireAdminApi();
    if (forbidden) return forbidden;

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    const resolvedParams = await context.params;
    const { id } = resolvedParams;

    const body = await request.json();
    const {
      name,
      slug,
      price,
      stock,
      description,
      content,
      image_url,
      image_url_2,
      unit_price_text,
      compare_at_price,
      origin,
      category_id,
      sales_channel,
    } = body;

    // Validation
    const marketFields = parseAdminMarketFields(body);
    if (!marketFields.ok) {
      return NextResponse.json(
        { success: false, error: marketFields.error },
        { status: 400 }
      );
    }
    // Manav ürününde açıklama kısa bir nottur, boş bırakılabilir.
    const isMarket = isMarketProduct({ sales_channel });
    if (
      !name ||
      !slug ||
      typeof price !== "number" ||
      typeof stock !== "number" ||
      (!description && !isMarket)
    ) {
      return NextResponse.json(
        { success: false, error: "Eksik veya hatalı ürün verisi" },
        { status: 400 }
      );
    }

    // Check if slug already exists for a different product
    const { data: existingProduct } = await supabase
      .from("products")
      .select("id")
      .eq("slug", slug)
      .neq("id", id)
      .maybeSingle();

    if (existingProduct) {
      return NextResponse.json(
        { success: false, error: "Bu slug zaten kullanılıyor. Lütfen farklı bir slug girin." },
        { status: 400 }
      );
    }

    const updateRow: Record<string, unknown> = {
      name,
      slug,
      price,
      compare_at_price: typeof compare_at_price === "number" ? compare_at_price : null,
      stock,
      description: description || null,
      // products.content kolonu canlıda yok; yalnızca doluysa gönderilir.
      ...(content ? { content } : {}),
      image_url: image_url || null,
      image_url_2: image_url_2 || null,
      unit_price_text: unit_price_text?.trim() || null,
      origin: origin?.trim() || null,
      ...marketFields.fields,
      updated_at: new Date().toISOString(),
    };

    if ("category_id" in body) {
      updateRow.category_id =
        typeof category_id === "string" && category_id.trim()
          ? category_id.trim()
          : null;
    }

    const { data, error } = await supabase
      .from("products")
      .update(updateRow)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Supabase update error:", error);
      // Handle duplicate slug error from database
      if (error.code === '23505' && error.message.includes('slug')) {
        return NextResponse.json(
          { success: false, error: "Bu slug zaten kullanılıyor. Lütfen farklı bir slug girin." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Ürün bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, product: data },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("API /admin/products/[id] PUT hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

/** Manav ürünü için tek tıkla "Bugün var / yok". */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const forbidden = await requireAdminApi();
    if (forbidden) return forbidden;

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    if (typeof body?.is_available_today !== "boolean") {
      return NextResponse.json(
        { success: false, error: "is_available_today true veya false olmalı" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("products")
      .update({
        is_available_today: body.is_available_today,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("sales_channel", MARKET_SALES_CHANNEL)
      .select("id, is_available_today")
      .maybeSingle();

    if (error) {
      console.error("Supabase availability update error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Manav ürünü bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, product: data }, { status: 200 });
  } catch (err: any) {
    console.error("API /admin/products/[id] PATCH hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const forbidden = await requireAdminApi();
    if (forbidden) return forbidden;

    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    const resolvedParams = await context.params;
    const { id } = resolvedParams;

    // Soft delete / archive: ürünü silmek yerine pasif hale getiriyoruz
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Supabase archive (soft delete) error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Ürün bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: any) {
    console.error("API /admin/products/[id] DELETE hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

