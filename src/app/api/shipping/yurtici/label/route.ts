export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bwipjs from "bwip-js";
import { PDFDocument, rgb, degrees } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs/promises";
import path from "node:path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");

    if (!orderId || typeof orderId !== "string") {
      console.error("[yurtici-label] orderId gerekli");
      return NextResponse.json(
        { error: "orderId gerekli" },
        { status: 400 }
      );
    }

    if (!supabase) {
      console.error("[yurtici-label] Supabase service client başlatılamadı");
      return NextResponse.json(
        { error: "Supabase client başlatılamadı. Env değişkenlerini kontrol et." },
        { status: 500 }
      );
    }

    // Fetch order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      console.error("[yurtici-label] Order fetch error:", orderError);
      return NextResponse.json(
        { error: "Sipariş bulunamadı" },
        { status: 404 }
      );
    }

    // Determine barcode value: ORDER_SEQ if available, otherwise use LT (cargoKey)
    // Yurtiçi Kargo barkod etiketi KARGO ANAHTAR (LT...) ile basılabiliyor
    const trackingNumber = order.shipping_tracking_number;
    const referenceNumber = order.shipping_reference_number;
    
    // Check if we have at least one identifier
    if (!trackingNumber && !referenceNumber) {
      console.error("[yurtici-label] Neither tracking number nor reference number found");
      return NextResponse.json(
        { error: "Kargo kaydı bulunamadı. Lütfen önce kargo oluşturun." },
        { status: 400 }
      );
    }

    // Use ORDER_SEQ if available, otherwise use LT (cargoKey)
    const barcodeValue = trackingNumber || referenceNumber || "";
    
    if (!barcodeValue) {
      return NextResponse.json(
        { error: "Barkod değeri bulunamadı" },
        { status: 400 }
      );
    }

    console.log(`[yurtici-label] Generating label with barcode: ${barcodeValue} (${trackingNumber ? 'ORDER_SEQ' : 'LT cargoKey'})`);

    // Generate barcode PNG using bwip-js (CODE128 format)
    // Note: includetext=false to avoid drawing text on barcode area.
    let barcodePng: Buffer;
    try {
      barcodePng = await bwipjs.toBuffer({
        bcid: "code128",
        text: barcodeValue,
        // JsBarcode equivalent intent:
        // format: CODE128, width: 2.2, height: 80, margin: 15, displayValue: false
        scaleX: 2.2,
        scaleY: 2.2,
        height: 21, // ~80px visual height equivalent
        includetext: false,
        paddingwidth: 15,
        paddingheight: 0,
      });
    } catch (barcodeErr: any) {
      console.error("[yurtici-label] Barcode generation error:", barcodeErr);
      return NextResponse.json(
        { error: `Barkod oluşturulamadı: ${barcodeErr.message}` },
        { status: 500 }
      );
    }

    // Create PDF with pdf-lib
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    // Load DejaVuSans font for Turkish characters
    const fontPath = path.join(process.cwd(), "public", "fonts", "DejaVuSans.ttf");
    const fontBytes = await fs.readFile(fontPath);
    const font = await pdfDoc.embedFont(fontBytes);

    // Helper: mm to points conversion (1 inch = 25.4mm = 72 points)
    const mmToPt = (mm: number) => (mm * 72) / 25.4;

    // Fixed physical base label size (portrait / dikey): 80mm x 100mm.
    // If barcode doesn't fit, label grows. Barcode never shrinks.
    const baseLabelWidthMm = 80;
    const baseLabelHeightMm = 100;
    const baseLabelWidthPoints = mmToPt(baseLabelWidthMm);
    const baseLabelHeightPoints = mmToPt(baseLabelHeightMm);

    const barcodeImage = await pdfDoc.embedPng(barcodePng);

    const pxToPt = (px: number) => (px * 72) / 96;
    const containerPadding = pxToPt(20); // .label { padding: 20px; }
    const quietZone = pxToPt(15); // minimum quiet zone
    const margin = containerPadding + quietZone;
    const minBarcodeWidth = pxToPt(300); // keep barcode strokes readable
    const minBarcodeHeight = pxToPt(100);

    // Vertical barcode: rotate image 90deg at draw time.
    const rotatedNaturalWidth = barcodeImage.height;
    const rotatedNaturalHeight = barcodeImage.width;
    const drawBarcodeWidth = Math.max(minBarcodeHeight, rotatedNaturalWidth);
    const drawBarcodeHeight = Math.max(minBarcodeWidth, rotatedNaturalHeight);

    // Required area so barcode is never scaled down.
    const minTopBlock = pxToPt(38);
    const minBottomBlock = pxToPt(50);
    const requiredPageWidth = drawBarcodeWidth + margin * 2;
    const requiredPageHeight = drawBarcodeHeight + minTopBlock + minBottomBlock;

    const pageWidth = Math.max(baseLabelWidthPoints, requiredPageWidth);
    const pageHeight = Math.max(baseLabelHeightPoints, requiredPageHeight);
    const contentWidth = pageWidth - margin * 2;

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.setSize(pageWidth, pageHeight);

    // White background is mandatory for scanner readability.
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
      color: rgb(1, 1, 1),
    });

    const companyText = "Tek Lezzet - Yurtiçi Kargo";
    const companySize = 12;
    const barcodeValueSize = 11;
    const addressSize = 9;

    const centerX = (text: string, size: number) =>
      margin + (contentWidth - font.widthOfTextAtSize(text, size)) / 2;

    // Layout blocks:
    // [Top] Company name
    // [Middle] Barcode (large and centered)
    // [Bottom] Barcode number
    // [Very bottom] Address
    const topY = pageHeight - pxToPt(24);
    const addressY = pxToPt(12);
    const barcodeNumberY = pxToPt(36);
    const barcodeAreaBottom = pxToPt(54);
    const barcodeAreaTop = pageHeight - pxToPt(38);
    const barcodeAreaHeight = Math.max(0, barcodeAreaTop - barcodeAreaBottom);

    page.drawText(companyText, {
      x: centerX(companyText, companySize),
      y: topY,
      size: companySize,
      font,
      color: rgb(0, 0, 0),
    });

    // Never shrink barcode to fit container.
    // If barcode is larger than area, page is already expanded above.
    const finalBarcodeWidth = drawBarcodeWidth;
    const finalBarcodeHeight = drawBarcodeHeight;

    const barcodeX = margin + (contentWidth - finalBarcodeWidth) / 2;
    const barcodeY = barcodeAreaBottom + (barcodeAreaHeight - finalBarcodeHeight) / 2;

    page.drawImage(barcodeImage, {
      x: barcodeX + finalBarcodeWidth,
      y: barcodeY,
      width: finalBarcodeWidth,
      height: finalBarcodeHeight,
      rotate: degrees(90),
    });

    page.drawText(barcodeValue, {
      x: centerX(barcodeValue, barcodeValueSize),
      y: barcodeNumberY,
      size: barcodeValueSize,
      font,
      color: rgb(0, 0, 0),
    });

    const addressText = `${order.address ?? "-"} ${order.district ?? "-"} ${order.city ?? "-"}`.trim().slice(0, 90);
    page.drawText(addressText, {
      x: centerX(addressText, addressSize),
      y: addressY,
      size: addressSize,
      font,
      color: rgb(0, 0, 0),
    });

    // Set PDF metadata for thermal label printing
    // No rotation, no scaling required.
    pdfDoc.setTitle(`Yurtiçi Kargo Etiketi - ${barcodeValue}`);
    pdfDoc.setCreator("Tek Lezzet");
    pdfDoc.setProducer("Tek Lezzet Label Generator");
    
    // Ensure only ONE page in PDF
    if (pdfDoc.getPageCount() > 1) {
      // Remove extra pages if any
      while (pdfDoc.getPageCount() > 1) {
        pdfDoc.removePage(pdfDoc.getPageCount() - 1);
      }
    }
    
    // Save PDF - ensures single page, exact size
    const pdfBytes = await pdfDoc.save();

    // Return PDF response with print-optimized headers
    // Headers ensure browser/print dialog uses exact size without fit-to-page
    const filename = `yurtici-${barcodeValue}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
        // Print hints: exact size, no scaling, single page
        "X-PDF-Page-Size": `${(pageWidth * 25.4 / 72).toFixed(2)}mm x ${(pageHeight * 25.4 / 72).toFixed(2)}mm`,
        "X-PDF-Single-Page": "true",
        "X-PDF-Rotation": "0",
      },
    });
  } catch (err: any) {
    console.error("[yurtici-label] Unexpected error:", err);
    return NextResponse.json(
      { error: err?.message || "Beklenmeyen bir hata oluştu" },
      { status: 500 }
    );
  }
}
