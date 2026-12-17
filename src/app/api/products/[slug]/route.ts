import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { RETAIL_SALES_CHANNEL } from "@/lib/products/retail-store";
import {
  RETAIL_SINGLE_PACK_REFERENCE,
  singlePriceFromPack,
} from "@/lib/products/retail-single-price";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    const resolvedParams = await context.params;
    const { slug } = resolvedParams;

    const { data, error } = await supabase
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
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .eq("sales_channel", RETAIL_SALES_CHANNEL)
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

    const reference = RETAIL_SINGLE_PACK_REFERENCE[slug];
    let product = data;
    if (reference) {
      const { data: pack } = await supabase
        .from("products")
        .select("price")
        .eq("slug", reference.packSlug)
        .eq("sales_channel", RETAIL_SALES_CHANNEL)
        .eq("is_active", true)
        .maybeSingle();
      const packPrice = Number(pack?.price);
      if (Number.isFinite(packPrice)) {
        product = { ...data, price: singlePriceFromPack(packPrice, reference.packQuantity) };
      }
    }

    return NextResponse.json(
      { success: true, product },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("API /products/[slug] hata:", err);
    return NextResponse.json(
      { success: false, error: err.message ?? "Bilinmeyen hata" },
      { status: 500 }
    );
  }
}

