import { NextResponse } from "next/server";
import {
  createOrderWithItems,
  orderQualifiesForFreeShippingPromo,
  resolveOrderItemsFromDatabase,
  type CreateOrderInput,
} from "@/lib/orders";
import {
  TurnstileVerificationError,
  verifyTurnstileToken,
} from "@/lib/turnstile/verify";
import { dispatchEmailsAfterOrderCreate } from "@/lib/email/dispatch-order-emails";
import { captureOrderAttributionFromRequest } from "@/lib/meta/order-attribution";
import { saveOrderAttributionWithTimeout } from "@/lib/meta/order-attribution-db";
import { sendOrderPurchaseCapi } from "@/lib/meta/send-order-purchase-capi";
import { supabase } from "@/lib/supabaseClient";
import { computeOrderTotals } from "@/lib/shipping/order-totals";
import { resolveOnlinePaymentDiscountParams } from "@/lib/payment/online-discount-math";
import { fetchOnlinePaymentDiscountSettings } from "@/lib/payment/online-discount-settings.server";
import {
  ONLINE_PAYMENT_EMAIL_ERROR_CODE,
  OnlinePaymentEmailError,
  validateOnlinePaymentEmail,
} from "@/lib/payment/online-payment-email";
import { createOrderPaymentAccessToken } from "@/lib/payment/order-payment-access";
import { createOrderViewAccessToken } from "@/lib/orders/order-access-token";
import { resolveCustomBoxesFromPayload } from "@/lib/custom-box/resolve-order";
import type { CustomBoxOrderPayload } from "@/types/custom-box";
import { isCustomBoxLocalPreview } from "@/lib/custom-box/preview";
import { isOnlinePaymentDiscountLocalPreview } from "@/lib/payment/online-discount-preview";
import { expireStalePendingPaymentOrders } from "@/lib/custom-box/expire-pending-payment";
import { validateAggregatedSourceStock } from "@/lib/custom-box/aggregate-stock";
import { buildOrderFinancialSummaryFromTotals } from "@/lib/orders/order-financial-summary";
import { buildMetaPurchaseItemsFromCheckout } from "@/lib/analytics/order-purchase-lines";
import { resolveOrderLinkUserId } from "@/lib/auth/customer-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { captureOrderSourceAttributionForOrder } from "@/lib/attribution/capture-order-source-attribution";
import {
  saveOrderSourceAttributionWithTimeout,
  saveOrderSourcePersistFailedRowIfAbsent,
} from "@/lib/attribution/order-source-attribution-db";
import { buildOrderSourcePersistFailedRow } from "@/lib/attribution/capture-order-source-attribution";
import type { MarketingAttributionClientBundle } from "@/lib/attribution/touch-types";

type CheckoutRequestBody = {
  customer_name: string;
  phone: string;
  email?: string | null;
  address: string;
  city: string;
  district: string;
  note?: string | null;
  payment_method: "havale" | "kapida" | "iyzico" | "cod";
  shipping_payment_type?: "cash" | "card" | null; // COD tahsilat tipi (nakit/kart)
  invoice_type?: "individual" | "corporate";
  invoice_company_name?: string | null;
  invoice_tax_number?: string | null;
  invoice_tax_office?: string | null;
  couponCode?: string | null;
  turnstile_token?: string | null;
  meta_event_source_url?: string | null;
  order_source_attribution?: MarketingAttributionClientBundle | null;
  items: Array<{
    product_id: string;
    product_name: string;
    unit_price: number;
    quantity: number;
  }>;
  custom_boxes?: CustomBoxOrderPayload[];
};

function validateRequest(body: any): asserts body is CheckoutRequestBody {
  if (!body || typeof body !== "object") {
    throw new Error("Geçersiz istek gövdesi.");
  }

  const requiredFields: Array<keyof CheckoutRequestBody> = [
    "customer_name",
    "phone",
    "address",
    "city",
    "district",
    "payment_method",
    "items",
  ];

  for (const field of requiredFields) {
    if (
      body[field] === undefined ||
      body[field] === null ||
      (typeof body[field] === "string" && body[field].trim() === "")
    ) {
      throw new Error(`Geçersiz istek: '${field}' alanı zorunludur.`);
    }
  }

  if (!Array.isArray(body.items)) {
    throw new Error("Geçersiz istek: 'items' bir dizi olmalı.");
  }

  const customBoxesInput = Array.isArray((body as CheckoutRequestBody).custom_boxes)
    ? (body as CheckoutRequestBody).custom_boxes!
    : [];

  if (body.items.length === 0 && customBoxesInput.length === 0) {
    throw new Error("Geçersiz istek: sepette ürün veya kutu bulunmalı.");
  }

  for (const [index, item] of body.items.entries()) {
    if (!item.product_id || !item.product_name) {
      throw new Error(
        `Geçersiz ürün satırı (index ${index}): product_id ve product_name zorunlu.`
      );
    }
    if (typeof item.unit_price !== "number" || isNaN(item.unit_price)) {
      throw new Error(
        `Geçersiz ürün satırı (index ${index}): unit_price sayısal olmalı.`
      );
    }
    if (typeof item.quantity !== "number" || item.quantity <= 0) {
      throw new Error(
        `Geçersiz ürün satırı (index ${index}): quantity 0'dan büyük olmalı.`
      );
    }
  }

  if (body.payment_method !== "havale" && body.payment_method !== "kapida" && body.payment_method !== "iyzico" && body.payment_method !== "cod") {
    throw new Error(
      "Geçersiz payment_method. Sadece 'havale', 'kapida', 'iyzico' veya 'cod' olabilir."
    );
  }

  // Online ödemede e-posta zorunlu; sipariş kaydı oluşmadan reddedilir.
  if (body.payment_method === "iyzico") {
    const emailCheck = validateOnlinePaymentEmail(body.email);
    if (!emailCheck.ok) throw new OnlinePaymentEmailError(emailCheck.error);
    body.email = emailCheck.email;
  }

  const invoiceType = body.invoice_type || "individual";
  if (invoiceType !== "individual" && invoiceType !== "corporate") {
    throw new Error("Geçersiz invoice_type. Sadece 'individual' veya 'corporate' olabilir.");
  }

  if (invoiceType === "corporate") {
    const companyName = String(body.invoice_company_name || "").trim();
    const taxOffice = String(body.invoice_tax_office || "").trim();
    const taxNumber = String(body.invoice_tax_number || "").trim();

    if (!companyName) {
      throw new Error("Geçersiz istek: 'invoice_company_name' alanı zorunludur.");
    }
    if (!taxOffice) {
      throw new Error("Geçersiz istek: 'invoice_tax_office' alanı zorunludur.");
    }
    if (!taxNumber) {
      throw new Error("Geçersiz istek: 'invoice_tax_number' alanı zorunludur.");
    }
    if (!/^\d+$/.test(taxNumber) || !(taxNumber.length === 10 || taxNumber.length === 11)) {
      throw new Error("Vergi numarası 10 (VKN) veya 11 (TCKN) haneli olmalıdır.");
    }
  }
}

export async function POST(req: Request) {
  if (isCustomBoxLocalPreview()) {
    return NextResponse.json(
      { success: false, error: "Önizleme modunda sipariş oluşturulamaz." },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as unknown;

    const earlyPayment =
      body && typeof body === "object"
        ? (body as CheckoutRequestBody).payment_method
        : null;
    if (
      isOnlinePaymentDiscountLocalPreview() &&
      earlyPayment === "iyzico"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Online ödeme indirimi önizleme modunda indirimli sipariş oluşturulamaz.",
        },
        { status: 403 }
      );
    }

    const turnstileToken =
      body && typeof body === "object"
        ? (body as CheckoutRequestBody).turnstile_token
        : undefined;

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      null;

    await verifyTurnstileToken(turnstileToken, clientIp);

    validateRequest(body);

    if (supabase) {
      try {
        await expireStalePendingPaymentOrders(supabase);
      } catch (expireErr) {
        console.warn("[orders-api] expire stale pending_payment:", expireErr);
      }
    }

    const {
      customer_name,
      phone,
      email = null,
      address,
      city,
      district,
      note = null,
      payment_method,
      shipping_payment_type: rawShippingPaymentType = null,
      invoice_type = "individual",
      invoice_company_name = null,
      invoice_tax_number = null,
      invoice_tax_office = null,
      couponCode = null,
      items,
      custom_boxes: rawCustomBoxes = [],
    } = body as CheckoutRequestBody;

    // Validate and normalize shipping_payment_type
    // Only allow "cash" or "card", default to null for non-COD orders
    let shipping_payment_type: "cash" | "card" | null = null;
    if (rawShippingPaymentType === "cash" || rawShippingPaymentType === "card") {
      shipping_payment_type = rawShippingPaymentType;
    } else if (rawShippingPaymentType !== null && rawShippingPaymentType !== undefined) {
      // Invalid value, log warning but don't fail
      console.warn(
        `[orders-api] Invalid shipping_payment_type: ${rawShippingPaymentType}, defaulting to null`
      );
    }

    // Debug: log normalized shipping_payment_type coming into orders API
    console.log("[orders-api-body]", {
      payment_method,
      rawShippingPaymentType,
      normalized_shipping_payment_type: shipping_payment_type,
    });

    const resolvedBoxes = await resolveCustomBoxesFromPayload(
      Array.isArray(rawCustomBoxes) ? rawCustomBoxes : []
    );

    const mappedItems =
      items.length > 0 ? await resolveOrderItemsFromDatabase(items) : [];

    if (mappedItems.length === 0 && resolvedBoxes.length === 0) {
      throw new Error("Sepetinizde ürün veya kutu bulunmuyor.");
    }

    if (supabase) {
      await validateAggregatedSourceStock(supabase, mappedItems, resolvedBoxes);
    }

    const productSubtotal = mappedItems.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0
    );
    const boxSubtotal = resolvedBoxes.reduce((sum, box) => sum + box.finalPrice, 0);
    const subtotal = productSubtotal + boxSubtotal;
    const isCOD = payment_method === "kapida" || payment_method === "cod";
    const onlineSettings = await fetchOnlinePaymentDiscountSettings();
    const onlineDiscount = resolveOnlinePaymentDiscountParams(
      payment_method,
      onlineSettings
    );
    // Kargo istemciden alınmaz; kampanya sunucu saatiyle ve veritabanındaki ürünlerle belirlenir.
    const freeShippingPromo = orderQualifiesForFreeShippingPromo(
      mappedItems,
      resolvedBoxes,
      new Date()
    );
    const previewTotals = computeOrderTotals({
      productSubtotal: subtotal,
      couponCode,
      isCod: isCOD,
      paymentMethod: payment_method,
      onlinePaymentDiscount: onlineDiscount,
      freeShippingPromo,
    });
    const totalPrice = previewTotals.total;
    const financialSummary = buildOrderFinancialSummaryFromTotals(previewTotals, subtotal);

    const orderData: CreateOrderInput = {
      customer_name,
      phone,
      email,
      address,
      city,
      district,
      note,
      payment_method,
      shipping_payment_type, // COD tahsilat tipi (cash/card)
      invoice_type,
      invoice_company_name,
      invoice_tax_number,
      invoice_tax_office,
      campaign_code: previewTotals.normalizedCoupon,
    };

    const supabaseAuth = await createSupabaseServerClient();
    const {
      data: { user: checkoutUser },
    } = await supabaseAuth.auth.getUser();
    const linkedUserId = resolveOrderLinkUserId(checkoutUser);

    const { orderId, createdAt, totalPrice: createdTotalPrice } =
      await createOrderWithItems(orderData, mappedItems, resolvedBoxes, linkedUserId, {
        onlinePaymentDiscountSettings: onlineSettings,
        freeShippingPromo,
      });

    const clientEventSourceUrl =
      body && typeof body === "object" && typeof (body as CheckoutRequestBody).meta_event_source_url === "string"
        ? (body as CheckoutRequestBody).meta_event_source_url
        : undefined;

    const attribution = captureOrderAttributionFromRequest({
      request: req,
      clientEventSourceUrl,
    });

    const clientSourceBundle =
      body && typeof body === "object" && (body as CheckoutRequestBody).order_source_attribution
        ? (body as CheckoutRequestBody).order_source_attribution
        : null;

    const sourceRow = captureOrderSourceAttributionForOrder({
      orderId,
      request: req,
      clientBundle: clientSourceBundle ?? null,
    });

    try {
      const [saveResult, sourceSaveResult] = await Promise.all([
        saveOrderAttributionWithTimeout(orderId, attribution).catch(() => ({
          ok: false as const,
        })),
        sourceRow
          ? saveOrderSourceAttributionWithTimeout(sourceRow).catch(() => ({
              ok: false as const,
            }))
          : Promise.resolve({ ok: true as const }),
      ]);

      if (!saveResult.ok) {
        console.warn(
          JSON.stringify({
            scope: "meta-attribution",
            event: "attribution_save_failed",
            orderId,
            reason: "timedOut" in saveResult && saveResult.timedOut ? "timeout" : "persist_error",
            attempts: "attempts" in saveResult ? saveResult.attempts ?? null : null,
          })
        );
      }
      if (sourceRow && !sourceSaveResult.ok) {
        console.warn(
          JSON.stringify({
            scope: "order-source-attribution",
            event: "attribution_save_failed",
            orderId,
            timedOut:
              "timedOut" in sourceSaveResult && sourceSaveResult.timedOut === true,
          })
        );
        void saveOrderSourcePersistFailedRowIfAbsent(
          buildOrderSourcePersistFailedRow(orderId, sourceRow.consent_granted)
        ).catch(() => undefined);
      }
    } catch {
      console.warn(
        JSON.stringify({
          scope: "meta-attribution",
          event: "attribution_save_failed",
          orderId,
          reason: "unexpected_error",
        })
      );
    }

    const isCashOnDelivery =
      payment_method === "kapida" || payment_method === "cod";

    if (isCashOnDelivery && supabase) {
      const { data: createdOrder } = await supabase
        .from("orders")
        .select("id, total_price, customer_name, phone, email, city, district")
        .eq("id", orderId)
        .single();

      await sendOrderPurchaseCapi({
        measurementRequestHost:
          req.headers.get("x-forwarded-host") || req.headers.get("host") || undefined,
        order: {
          id: orderId,
          total_price: createdOrder?.total_price ?? totalPrice,
          customer_name,
          phone,
          email,
          city,
          district,
        },
        items: buildMetaPurchaseItemsFromCheckout(
          mappedItems.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            product_name: item.product_name,
          })),
          resolvedBoxes
        ),
        snapshot: attribution,
        requireDbClaim: false,
      });
    }

    try {
      await dispatchEmailsAfterOrderCreate(orderId, payment_method);
    } catch (mailErr) {
      console.error("[order-confirmation-mail] failed:", mailErr);
    }

    const responseBody: Record<string, unknown> = {
      success: true,
      orderId,
      totalPrice: createdTotalPrice,
      message: "Siparişiniz başarıyla oluşturuldu.",
    };
    responseBody.paymentAccessToken = createOrderPaymentAccessToken(
      orderId,
      createdAt
    );
    responseBody.orderViewToken = createOrderViewAccessToken(orderId, createdAt);

    return NextResponse.json(responseBody, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof TurnstileVerificationError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }

    if (error instanceof OnlinePaymentEmailError) {
      return NextResponse.json(
        { success: false, code: ONLINE_PAYMENT_EMAIL_ERROR_CODE, error: error.message },
        { status: 400 }
      );
    }

    console.error("Sipariş oluşturma hatası:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Sipariş oluşturulurken bilinmeyen bir hata oluştu.";
    const status =
      message.includes("Sepetinizde") ||
      message.includes("satışta değil") ||
      message.includes("stok")
        ? 400
        : 500;
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status }
    );
  }
}
