// src/app/api/products/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { getSupabaseServiceRoleClient } from "@/lib/supabase/service-role-client";
import { filterRetailStoreProducts, RETAIL_SALES_CHANNEL } from "@/lib/products/retail-store";
import { parseAdminMarketFields } from "@/lib/manav/admin-fields";
import { isMarketProduct, MARKET_SALES_CHANNEL } from "@/lib/manav/market-product";
import { applyRetailSinglePrices } from "@/lib/products/retail-single-price";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseKey = supabaseServiceKey || supabaseAnonKey;

// Ortam değişkeni yoksa erkenden patlayalım:
if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase env değişkenleri eksik!");
}

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export async function GET(request: Request) {
  try {
    if (!supabase) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Supabase client başlatılamadı. NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY (veya NEXT_PUBLIC_SUPABASE_ANON_KEY) kontrol edin.",
        },
        { status: 500 }
      );
    }

    const url = new URL(request.url);
    const requestedInactive = url.searchParams.get("include_inactive") === "1";
    let includeInactive = false;
    if (requestedInactive) {
      const forbidden = await requireAdminApi();
      includeInactive = forbidden == null;
    }

    let query = supabase
      .from("products")
      .select(
        `
        *,
        category:categories (
          id,
          slug,
          name,
          sort_order
        )
      `
      );

    // Perakende vitrin: 995 kampanya ve manav SKU'ları hariç. Admin listesi manavı da görür.
    query = includeInactive
      ? query.in("sales_channel", [RETAIL_SALES_CHANNEL, MARKET_SALES_CHANNEL])
      : query.eq("sales_channel", RETAIL_SALES_CHANNEL);

    if (!includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query.order("sort_order", {
      ascending: true,
    });

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    const products = includeInactive
      ? data
      : applyRetailSinglePrices(filterRetailStoreProducts(data ?? []));

    return NextResponse.json(
      { success: true, products },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("API /products hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const forbidden = await requireAdminApi();
    if (forbidden) return forbidden;

    const serviceSupabase = getSupabaseServiceRoleClient();
    const writeClient = serviceSupabase ?? supabase;

    if (!writeClient) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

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

    // Check if slug already exists
    const { data: existingProduct } = await writeClient
      .from("products")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existingProduct) {
      return NextResponse.json(
        { success: false, error: "Bu slug zaten kullanılıyor. Lütfen farklı bir slug girin." },
        { status: 400 }
      );
    }

    const { data, error } = await writeClient
      .from("products")
      .insert({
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
        category_id:
          typeof category_id === "string" && category_id.trim()
            ? category_id.trim()
            : null,
        ...marketFields.fields,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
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

    return NextResponse.json(
      { success: true, product: data },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("API /products POST hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}
