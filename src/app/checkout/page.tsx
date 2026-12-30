'use client';

import { useState, FormEvent, useEffect, useMemo, useRef } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { COUPON_CODE, normalizeCoupon } from '@/lib/coupons';
import { resolveFreeShippingPromoCart } from '@/lib/shipping/free-shipping-promo';
import { COD_FEE } from '@/lib/shipping';
import { computeOrderTotals } from '@/lib/shipping/order-totals';
import { META_EVENT_NAMES } from '@/lib/meta/constants';
import { buildMetaEventId } from '@/lib/meta/eventId';
import { trackBrowserEvent } from '@/lib/meta/track-browser-event';
import CheckoutOrderSummary from './CheckoutOrderSummary';
import {
  useOnlinePaymentDiscountConfig,
  useOnlinePaymentDiscountParams,
} from '@/components/payment/OnlinePaymentDiscountNotice';
import CheckoutTurnstile, { type CheckoutTurnstileRef } from './CheckoutTurnstile';
import CheckoutProgressSteps from '@/components/checkout/CheckoutProgressSteps';
import { useSiteHeaderOffset } from '@/components/urunlerimiz/product-detail/useSiteHeaderOffset';
import { sendGa4BeginCheckout, tryGa4 } from '@/lib/analytics/ga4-ecommerce';
import {
  metaContentIdsFromCustomBoxes,
  metaUniqueContentIds,
} from '@/lib/meta/custom-box-tracking-ids';
import { getMarketingAttributionBundleForCheckout } from '@/lib/attribution/marketing-attribution-store';
import {
  clearBuyNowSession,
  readBuyNowSession,
  type BuyNowSession,
} from '@/lib/cart/buy-now-session';
import { getEligibleProductSubtotalForShipping } from '@/lib/cart/shipping-subtotal';
import { evaluateJarMinimum } from '@/lib/cart/minimum-jars';
import { validateOnlinePaymentEmail } from '@/lib/payment/online-payment-email';
import { isMarketProduct, MARKET_SALES_CHANNEL } from '@/lib/manav/market-product';

const META_PIXEL_READY_EVENT = 'meta-pixel-ready';
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

const inputClass = (hasError: boolean) =>
  `w-full min-h-[48px] rounded-lg border px-4 py-2.5 text-[#242424] focus:border-[#35452E] focus:outline-none focus:ring-2 focus:ring-[#35452E]/25 ${
    hasError ? 'border-red-500' : 'border-[#E8E2D8]'
  }`;

const textareaClass = (hasError: boolean) =>
  `w-full rounded-lg border px-4 py-3 text-[#242424] focus:border-[#35452E] focus:outline-none focus:ring-2 focus:ring-[#35452E]/25 ${
    hasError ? 'border-red-500' : 'border-[#E8E2D8]'
  }`;

const paymentOptionClass = (selected: boolean) =>
  `flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
    selected ? 'border-[#35452E] bg-[#F7F3E8]' : 'border-[#E8E2D8] bg-white'
  }`;

function CheckoutSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[#E8E2D8] bg-white p-5 md:p-6 lg:p-5">
      <h2 className="mb-4 font-playfair text-xl font-extrabold text-[#111111] md:text-[1.35rem] lg:mb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

const radioClass =
  'mt-1 h-4 w-4 shrink-0 border-[#E8E2D8] text-[#35452E] accent-[#35452E] focus:ring-[#35452E]';

function resolveNonIyzicoPaymentMethod(
  formPaymentMethod: string
): 'kapida' | 'havale' | null {
  if (formPaymentMethod === 'kapida-odeme') {
    return 'kapida';
  }
  if (formPaymentMethod === 'havale-odeme') {
    return 'havale';
  }
  return null;
}

// Helper function to execute scripts from HTML content
function executeScripts(container: HTMLElement) {
  const scripts = container.querySelectorAll('script');
  scripts.forEach((oldScript) => {
    const newScript = document.createElement('script');
    Array.from(oldScript.attributes).forEach((attr) => {
      newScript.setAttribute(attr.name, attr.value);
    });
    newScript.appendChild(document.createTextNode(oldScript.innerHTML));
    oldScript.parentNode?.replaceChild(newScript, oldScript);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, customBoxes, getTotalPrice, clearCart } = useCart();
  const headerOffset = useSiteHeaderOffset();
  /** Header ölçülene kadar güvenli varsayılan — sticky top sıfır kalmasın */
  const stickyTop = (headerOffset > 0 ? headerOffset : 88) + 12;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showIyzicoForm, setShowIyzicoForm] = useState(false);
  const [iyzicoFormContent, setIyzicoFormContent] = useState<string | null>(null);
  const iyzicoContainerRef = useRef<HTMLDivElement>(null);
  const apiErrorRef = useRef<HTMLDivElement>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const initiateCheckoutTrackedRef = useRef(false);
  const initiateCheckoutEventIdRef = useRef<string | null>(null);
  const checkoutModeRef = useRef<boolean | null>(null);
  const hemenAl = useSearchParams().get('hemenAl') === '1';
  const turnstileRef = useRef<CheckoutTurnstileRef>(null);
  const submitLockRef = useRef(false);
  const [checkoutSourceReady, setCheckoutSourceReady] = useState(false);
  const [buyNowSession, setBuyNowSession] = useState<BuyNowSession | null>(null);

  useEffect(() => {
    if (!hemenAl) {
      clearBuyNowSession();
      setBuyNowSession(null);
    } else {
      setBuyNowSession(readBuyNowSession());
    }
    setCheckoutSourceReady(true);
  }, [hemenAl]);

  const isBuyNowCheckout = checkoutSourceReady && buyNowSession != null;

  const checkoutItems = useMemo(() => {
    if (isBuyNowCheckout && buyNowSession) {
      return [
        {
          product: buyNowSession.product,
          quantity: buyNowSession.quantity,
          imageUrl: buyNowSession.product.image_url ?? null,
        },
      ];
    }
    return items;
  }, [isBuyNowCheckout, buyNowSession, items]);

  const checkoutBoxes = useMemo(
    () => (isBuyNowCheckout ? [] : customBoxes),
    [isBuyNowCheckout, customBoxes]
  );

  const jarState = useMemo(() => evaluateJarMinimum(checkoutItems), [checkoutItems]);
  const jarCheckoutMessage = jarState.message;
  const jarWaivedNotice = jarState.waived ? jarState.progressLabel : null;

  // Form state
  const [formData, setFormData] = useState({
    // Contact info
    fullName: '',
    phone: '',
    email: '',
    // Address
    addressTitle: '',
    addressLine: '',
    city: '',
    district: '',
    postalCode: '',
    deliveryNote: '',
    // Corporate invoice
    corporateInvoice: false,
    companyName: '',
    taxNumber: '',
    taxOffice: '',
    // Shipping
    shippingMethod: 'yurtici-kargo',
    // Payment
    paymentMethod: 'siteden-odeme',
    codPaymentType: 'card' as 'cash' | 'card',
    // Confirmation
    termsAccepted: false,
    privacyAccepted: false,
  });

  // Format price helper
  const formatPrice = (price: number) => {
    return price.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const subtotal = useMemo(() => {
    if (isBuyNowCheckout) {
      return getEligibleProductSubtotalForShipping(checkoutItems);
    }
    return getTotalPrice();
  }, [isBuyNowCheckout, checkoutItems, getTotalPrice]);
  const isCodPayment = formData.paymentMethod === 'kapida-odeme';
  const isIyzicoPayment = formData.paymentMethod === 'siteden-odeme';
  const {
    marketingLine: onlineMarketingLine,
    active: onlinePromoActive,
    percent: onlinePromoPercent,
  } = useOnlinePaymentDiscountConfig();
  const onlineDiscountParams = useOnlinePaymentDiscountParams();
  const promoActive = useFreeShippingPromoActive();
  const { applies: freeShippingPromo } = resolveFreeShippingPromoCart({
    promoActive,
    lines: checkoutItems,
    boxes: checkoutBoxes,
  });
  const orderTotals = computeOrderTotals({
    productSubtotal: subtotal,
    couponCode: appliedCoupon,
    isCod: isCodPayment,
    paymentMethod: isIyzicoPayment
      ? 'iyzico'
      : formData.paymentMethod === 'havale-odeme'
        ? 'havale'
        : isCodPayment
          ? 'kapida'
          : null,
    onlinePaymentDiscount: isIyzicoPayment ? onlineDiscountParams : null,
    freeShippingPromo,
  });
  const shipping = orderTotals.shippingFee;
  const discountAmount = orderTotals.discountAmount;
  const onlinePaymentDiscountAmount = orderTotals.onlinePaymentDiscountAmount;
  const codFee = orderTotals.codFee;
  const total = orderTotals.total;

  useEffect(() => {
    if (!checkoutSourceReady) return;
    if (checkoutModeRef.current !== null && checkoutModeRef.current !== isBuyNowCheckout) {
      initiateCheckoutTrackedRef.current = false;
      initiateCheckoutEventIdRef.current = null;
    }
    checkoutModeRef.current = isBuyNowCheckout;
    if (checkoutItems.length === 0 && checkoutBoxes.length === 0) return;

    const contentIds = [
      ...checkoutItems.map((item) => item.product.id).filter(Boolean),
      ...metaContentIdsFromCustomBoxes(checkoutBoxes),
    ];
    const metaContentIds = metaUniqueContentIds(contentIds);
    const numItems =
      checkoutItems.reduce((sum, item) => sum + item.quantity, 0) +
      checkoutBoxes.reduce((sum, box) => sum + box.capacity, 0);
    const value = subtotal;

    if (metaContentIds.length === 0 || numItems <= 0 || value <= 0) return;

    const ga4Items = [
      ...checkoutItems.map((item) => ({
        item_id: item.product.id,
        item_name: item.product.name,
        price: item.product.price || 0,
        quantity: item.quantity,
        ...(isMarketProduct(item.product) ? { item_category: MARKET_SALES_CHANNEL } : {}),
      })),
      ...checkoutBoxes.map((box) => ({
        item_id: `custom_box_${box.id}`,
        item_name: box.label,
        price: box.finalPrice,
        quantity: 1,
      })),
    ];

    const tryTrackInitiateCheckout = (): boolean => {
      if (initiateCheckoutTrackedRef.current) return true;

      if (typeof window === 'undefined' || !window.fbq) return false;

      if (!initiateCheckoutEventIdRef.current) {
        initiateCheckoutEventIdRef.current = buildMetaEventId(
          META_EVENT_NAMES.INITIATE_CHECKOUT,
          `${metaContentIds.join('_')}_${Date.now()}`
        );
      }

      const eventId = initiateCheckoutEventIdRef.current;

      const tracked = trackBrowserEvent(
        META_EVENT_NAMES.INITIATE_CHECKOUT,
        eventId,
        {
          content_ids: metaContentIds,
          content_type: 'product',
          num_items: numItems,
          value,
          currency: 'TRY',
        },
        '/checkout'
      );

      if (tracked) {
        initiateCheckoutTrackedRef.current = true;
        tryGa4((gtag) => {
          sendGa4BeginCheckout(gtag, { value, items: ga4Items });
        });
      }
      return tracked;
    };

    if (tryTrackInitiateCheckout()) {
      return;
    }

    const onPixelReady = () => {
      tryTrackInitiateCheckout();
    };

    window.addEventListener(META_PIXEL_READY_EVENT, onPixelReady);

    const timer = window.setInterval(() => {
      if (tryTrackInitiateCheckout()) {
        window.clearInterval(timer);
      }
    }, 100);

    return () => {
      window.removeEventListener(META_PIXEL_READY_EVENT, onPixelReady);
      window.clearInterval(timer);
    };
  }, [checkoutSourceReady, isBuyNowCheckout, checkoutItems, checkoutBoxes, subtotal]);

  // Render iyzico form content when available
  useEffect(() => {
    if (showIyzicoForm && iyzicoFormContent && iyzicoContainerRef.current) {
      iyzicoContainerRef.current.innerHTML = iyzicoFormContent;
      executeScripts(iyzicoContainerRef.current);
    }
  }, [showIyzicoForm, iyzicoFormContent]);

  // Hata kutusu sayfanın üstünde; buton altta kaldığı için kutuyu görünür yap
  useEffect(() => {
    if (!apiError) return;
    apiErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [apiError]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    const normalizedValue =
      name === 'taxNumber' ? value.replace(/\D/g, '') : value;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : normalizedValue,
    }));

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleRadioChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // E-posta kuralı ödeme yöntemine bağlı; eski uyarı kalmasın
    if (name === 'paymentMethod' && errors.email) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.email;
        return newErrors;
      });
    }
  };

  const handleApplyCoupon = () => {
    const normalized = normalizeCoupon(couponInput);
    if (!normalized) {
      setAppliedCoupon(null);
      setCouponError('Kupon kodu giriniz.');
      return;
    }

    if (normalized === COUPON_CODE) {
      setAppliedCoupon(COUPON_CODE);
      setCouponError(null);
    } else {
      setAppliedCoupon(null);
      setCouponError('Geçersiz kupon kodu.');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Contact info validation
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Ad Soyad gereklidir';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefon numarası gereklidir';
    }
    // Online ödemede e-posta zorunlu; diğer yöntemlerde isteğe bağlı ama girildiyse geçerli olmalı
    if (formData.paymentMethod === 'siteden-odeme') {
      const emailCheck = validateOnlinePaymentEmail(formData.email);
      if (!emailCheck.ok) newErrors.email = emailCheck.error;
    } else if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Geçerli bir e-posta adresi giriniz';
    }

    // Address validation
    if (!formData.addressLine.trim()) {
      newErrors.addressLine = 'Adres satırı gereklidir';
    }
    if (!formData.city.trim()) {
      newErrors.city = 'İl gereklidir';
    }
    if (!formData.district.trim()) {
      newErrors.district = 'İlçe gereklidir';
    }

    // Corporate invoice validation
    if (formData.corporateInvoice) {
      if (!formData.companyName.trim()) {
        newErrors.companyName = 'Firma adı gereklidir';
      }
      if (!formData.taxOffice.trim()) {
        newErrors.taxOffice = 'Vergi dairesi gereklidir';
      }
      const taxNumber = formData.taxNumber.trim();
      if (!taxNumber) {
        newErrors.taxNumber = 'Vergi numarası gereklidir';
      } else if (!(taxNumber.length === 10 || taxNumber.length === 11)) {
        newErrors.taxNumber = 'Vergi numarası 10 (VKN) veya 11 (TCKN) haneli olmalıdır.';
      }
    }

    // Confirmation checkboxes
    if (!formData.termsAccepted) {
      newErrors.termsAccepted = 'Bu onay gereklidir';
    }
    if (!formData.privacyAccepted) {
      newErrors.privacyAccepted = 'Bu onay gereklidir';
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      const fieldOrder = [
        'fullName',
        'phone',
        'email',
        'addressLine',
        'city',
        'district',
        'companyName',
        'taxNumber',
        'taxOffice',
        'termsAccepted',
        'privacyAccepted',
      ];
      const first = fieldOrder.find((k) => newErrors[k]);
      const el = first ? document.getElementById(first) : null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus();
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (submitLockRef.current || isSubmitting) {
      return;
    }

    const jarCheckoutMessage = evaluateJarMinimum(checkoutItems).message;
    if (jarCheckoutMessage) {
      setApiError(jarCheckoutMessage);
      return;
    }

    if (!validateForm()) {
      return;
    }

    submitLockRef.current = true;

    if (!TURNSTILE_SITE_KEY) {
      setApiError('Güvenlik doğrulaması yapılandırılmamış. Sipariş gönderilemez.');
      submitLockRef.current = false;
      return;
    }

    setIsSubmitting(true);
    setApiError(null);
    setSuccessMessage(null);

    let turnstileToken: string;
    try {
      turnstileToken = await turnstileRef.current!.execute();
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Güvenlik doğrulaması tamamlanamadı. Lütfen tekrar deneyin.'
      );
      turnstileRef.current?.reset();
      setIsSubmitting(false);
      submitLockRef.current = false;
      return;
    }

    // Debug: log selected COD payment type at checkout submit time
    try {
      console.log("[checkout-submit]", {
        paymentMethod: formData.paymentMethod,
        codPaymentType: formData.codPaymentType,
      });
    } catch {
      // ignore logging errors in browser (some environments may block console)
    }

    const metaEventSourceUrl =
      typeof window !== 'undefined' ? window.location.href : undefined;
    const orderSourceAttribution = getMarketingAttributionBundleForCheckout();

    // Check if iyzico payment is selected
    if (formData.paymentMethod === 'siteden-odeme') {
      // iyzico payment flow
      try {
        // First, create order with pending_payment status
        const invoiceType = formData.corporateInvoice ? 'corporate' : 'individual';
        const orderData = {
          customer_name: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim() || null,
          address: formData.addressLine.trim(),
          city: formData.city.trim(),
          district: formData.district.trim(),
          note: formData.deliveryNote.trim() || null,
          payment_method: 'iyzico',
          invoice_type: invoiceType,
          invoice_company_name: formData.corporateInvoice ? formData.companyName.trim() : null,
          invoice_tax_number: formData.corporateInvoice ? formData.taxNumber.trim() : null,
          invoice_tax_office: formData.corporateInvoice ? formData.taxOffice.trim() : null,
          couponCode: appliedCoupon,
          turnstile_token: turnstileToken,
          meta_event_source_url: metaEventSourceUrl,
          ...(orderSourceAttribution
            ? { order_source_attribution: orderSourceAttribution }
            : {}),
          items: checkoutItems.map((item) => ({
            product_id: item.product.id,
            product_name: item.product.name,
            unit_price: item.product.price || 0,
            quantity: item.quantity,
          })),
          custom_boxes: checkoutBoxes.map((box) => ({
            sizeId: box.sizeId,
            lines: box.lines.map((line) => ({
              boxProductId: line.boxProductId,
              quantity: line.quantity,
            })),
          })),
        };

        // Create order
        const orderResponse = await fetch('/api/orders', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(orderData),
        });

        const orderResult = await orderResponse.json();

        if (!orderResponse.ok || !orderResult.success) {
          throw new Error(orderResult.error || 'Sipariş oluşturulurken bir hata oluştu');
        }

        const orderId = orderResult.orderId;
        if (isBuyNowCheckout) {
          clearBuyNowSession();
        }
        const paymentAccessToken =
          typeof orderResult.paymentAccessToken === 'string'
            ? orderResult.paymentAccessToken
            : null;

        if (!paymentAccessToken) {
          throw new Error('Ödeme yetkisi oluşturulamadı. Lütfen tekrar deneyin.');
        }

        const acknowledgedAtSubmit = total;
        const serverOrderTotal = Number(orderResult.totalPrice);
        if (
          Number.isFinite(serverOrderTotal) &&
          Math.abs(serverOrderTotal - acknowledgedAtSubmit) > 0.02
        ) {
          throw new Error(
            `Sipariş tutarı güncellendi: ${formatPrice(serverOrderTotal)} ₺. Lütfen özet tutarını kontrol edip tekrar deneyin.`
          );
        }

        const clientAcknowledgedTotal = Number.isFinite(serverOrderTotal)
          ? serverOrderTotal
          : acknowledgedAtSubmit;

        // Initialize iyzico payment
        const iyzicoResponse = await fetch('/api/payment/iyzico/initialize', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            orderId,
            paymentAccessToken,
            clientAcknowledgedTotal,
          }),
        });

        // Sunucu JSON dışı yanıt verirse (ör. 502) müşteri yine anlaşılır bir uyarı görür
        const iyzicoResult = await iyzicoResponse.json().catch(() => ({}));

        if (!iyzicoResponse.ok || !iyzicoResult.ok || !iyzicoResult.checkoutFormContent) {
          if (
            iyzicoResponse.status === 409 &&
            (iyzicoResult.code === 'ORDER_TOTAL_CHANGED' ||
              iyzicoResult.code === 'CLIENT_TOTAL_MISMATCH')
          ) {
            const serverTotal = Number(iyzicoResult.serverTotal);
            const suffix = Number.isFinite(serverTotal)
              ? ` Güncel tutar: ${formatPrice(serverTotal)} ₺.`
              : '';
            throw new Error(
              (iyzicoResult.error as string) ||
                `Ödeme tutarı değişti.${suffix} Lütfen sayfayı yenileyip tekrar deneyin.`
            );
          }
          throw new Error(iyzicoResult.error || 'Ödeme formu açılamadı. Lütfen tekrar deneyin.');
        }

        // Show iyzico form
        setIyzicoFormContent(iyzicoResult.checkoutFormContent);
        setShowIyzicoForm(true);
        setIsSubmitting(false);
        submitLockRef.current = false;

        // Scroll to form
        setTimeout(() => {
          iyzicoContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } catch (error) {
        setApiError(error instanceof Error ? error.message : 'Ödeme başlatılırken bir hata oluştu');
        turnstileRef.current?.reset();
        setIsSubmitting(false);
        submitLockRef.current = false;
      }
      return;
    }

    const paymentMethod = resolveNonIyzicoPaymentMethod(formData.paymentMethod);
    if (!paymentMethod) {
      setApiError('Geçersiz ödeme yöntemi seçildi.');
      setIsSubmitting(false);
      submitLockRef.current = false;
      return;
    }

    // Prepare order data for API
    const invoiceType = formData.corporateInvoice ? 'corporate' : 'individual';
    const orderData = {
      customer_name: formData.fullName.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim() || null,
      address: formData.addressLine.trim(),
      city: formData.city.trim(),
      district: formData.district.trim(),
      note: formData.deliveryNote.trim() || null,
      payment_method: paymentMethod,
      // COD tahsilat tipi: Kapıda Nakit/Kart seçimine göre belirlenir
      shipping_payment_type: paymentMethod === 'kapida' ? formData.codPaymentType : null,
      invoice_type: invoiceType,
      invoice_company_name: formData.corporateInvoice ? formData.companyName.trim() : null,
      invoice_tax_number: formData.corporateInvoice ? formData.taxNumber.trim() : null,
      invoice_tax_office: formData.corporateInvoice ? formData.taxOffice.trim() : null,
      couponCode: appliedCoupon,
      turnstile_token: turnstileToken,
      meta_event_source_url: metaEventSourceUrl,
      ...(orderSourceAttribution
        ? { order_source_attribution: orderSourceAttribution }
        : {}),
      items: checkoutItems.map((item) => ({
        product_id: item.product.id,
        product_name: item.product.name,
        unit_price: item.product.price || 0,
        quantity: item.quantity,
      })),
      custom_boxes: checkoutBoxes.map((box) => ({
        sizeId: box.sizeId,
        lines: box.lines.map((line) => ({
          boxProductId: line.boxProductId,
          quantity: line.quantity,
        })),
      })),
    };

    try {
      // Debug: log body that will be sent to /api/orders
      try {
        console.log("[checkout-submit-order-body]", {
          payment_method: orderData.payment_method,
          shipping_payment_type: orderData.shipping_payment_type,
        });
      } catch {
        // ignore
      }
      // POST to API
      const response = await fetch('/api/orders', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Sipariş gönderilirken bir hata oluştu');
      }

      // Success
      setSuccessMessage('Siparişiniz başarıyla alındı.');
      
      if (isBuyNowCheckout) {
        clearBuyNowSession();
      } else {
        clearCart();
      }

      // Redirect after 2 seconds
      const viewToken =
        typeof result.orderViewToken === 'string' ? result.orderViewToken : '';
      setTimeout(() => {
        if (viewToken && result.orderId) {
          const params = new URLSearchParams({
            orderId: result.orderId,
            viewToken,
          });
          window.location.href = `/api/orders/thank-you-session?${params.toString()}`;
        } else {
          router.push('/tesekkurler');
        }
      }, 2000);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Sipariş gönderilirken bir hata oluştu');
      turnstileRef.current?.reset();
    } finally {
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const orderSummaryProps = {
    formatPrice,
    subtotal,
    shipping,
    isCodPayment,
    codFee,
    total,
    discountAmount,
    basketDiscountAmount: orderTotals.basketDiscountAmount,
    basketDiscountPercent: orderTotals.basketDiscountPercent,
    totalDiscountAmount: orderTotals.totalDiscountAmount,
    onlinePaymentDiscountAmount,
    onlinePaymentDiscountPercent: orderTotals.onlinePaymentDiscountPercent,
    couponInput,
    onCouponInputChange: setCouponInput,
    onApplyCoupon: handleApplyCoupon,
    appliedCoupon,
    couponError,
    onClearCouponError: () => setCouponError(null),
    couponDiscountPercent: orderTotals.discountPercent,
    couponCodeLabel: COUPON_CODE,
    isSubmitting,
    isIyzicoPayment,
    onSubmitClick: handleSubmit,
    couponCodeForWhatsapp: appliedCoupon,
    items: checkoutItems,
    customBoxes: checkoutBoxes,
    jarCheckoutMessage,
    jarWaivedNotice,
    stickyTop,
  };

  if (!checkoutSourceReady) {
    return (
      <main className="min-h-screen bg-white px-4 py-16 text-center text-[#242424]">
        <p className="text-sm">Ödeme ekranı hazırlanıyor...</p>
      </main>
    );
  }

  if (checkoutItems.length === 0 && checkoutBoxes.length === 0) {
    return (
      <main className="min-h-screen max-lg:overflow-x-clip bg-white pb-14 pt-6 md:pb-16 md:pt-8 lg:overflow-visible">
        <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 md:px-6 lg:px-8">
          <CheckoutProgressSteps current="checkout" />
          <div className="flex flex-col items-center py-16 text-center md:py-20">
            <h2 className="font-playfair text-2xl font-semibold text-[#242424]">Sepetiniz boş</h2>
            <p className="mt-2 max-w-sm text-sm text-[#242424]/75">
              Ödeme yapmak için sepetinizde ürün bulunmalıdır.
            </p>
            <Link
              href="/cart"
              className="mt-8 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724]"
            >
              Sepete Dön
            </Link>
          </div>
        </div>
      </main>
    );
  }


  return (
    <main className="min-h-screen max-lg:overflow-x-clip bg-white pb-14 pt-6 md:pb-16 md:pt-8 lg:overflow-visible">
      <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 md:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#242424] md:mb-6">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <li>
              <Link href="/" className="transition-colors hover:text-[#35452E]">
                Ana Sayfa
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li>
              <Link href="/cart" className="transition-colors hover:text-[#35452E]">
                Sepetim
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li className="font-medium text-[#35452E]" aria-current="page">
              Ödeme
            </li>
          </ol>
        </nav>

        <CheckoutProgressSteps current="checkout" />

        <header className="mb-6 md:mb-8">
          <h1 className="scroll-mt-24 font-playfair text-[1.75rem] font-semibold text-[#242424] md:text-4xl">
            Teslimat ve Ödeme
          </h1>
          <p className="mt-2 text-sm text-[#242424]/75">Üye olmadan güvenle sipariş verebilirsiniz. Giriş zorunlu değildir.</p>
          {isBuyNowCheckout && (
            <p className="mt-2 rounded-lg bg-[#F7F3E8] px-3 py-2 text-sm text-[#242424]">
              Bu ödeme seçtiğiniz ürün ve adet içindir. Sepetinizdeki diğer ürünler silinmedi.
            </p>
          )}
        </header>

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg flex items-center">
            <svg
              className="w-5 h-5 mr-2 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert */}
        {apiError && (
          <div
            ref={apiErrorRef}
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center"
          >
            <svg
              className="w-5 h-5 mr-2 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <span>{apiError}</span>
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-[minmax(0,65%)_minmax(280px,35%)] lg:items-stretch lg:gap-10">
          <div className="min-w-0">
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-6 lg:space-y-4">
              {/* 1. Contact Info */}
              <CheckoutSection title="İletişim Bilgileri">
                <p className="mb-4 text-sm text-[#242424]/80 lg:mb-3">
                  {isIyzicoPayment
                    ? 'Üye olmadan sipariş verebilirsiniz. Online kartla ödemede ad soyad, cep telefonu ve e-posta zorunludur.'
                    : 'Üye olmadan sipariş verebilirsiniz. Ad soyad ve cep telefonu zorunludur; e-posta isteğe bağlıdır.'}
                </p>
                <div className="space-y-4 lg:space-y-3">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div>
                      <label htmlFor="fullName" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        Ad Soyad <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="fullName"
                        name="fullName"
                        autoComplete="name"
                        value={formData.fullName}
                        onChange={handleInputChange}
                        className={inputClass(Boolean(errors.fullName))}
                        placeholder="Adınız ve soyadınız"
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-sm text-red-500">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="phone" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        Telefon Numarası <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        inputMode="tel"
                        autoComplete="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className={inputClass(Boolean(errors.phone))}
                        placeholder="05XX XXX XX XX"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-sm text-red-500">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-1 block text-sm font-extrabold text-[#111111]">
                      E-posta Adresi{isIyzicoPayment && <span className="text-red-500"> *</span>}
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={inputClass(Boolean(errors.email))}
                      placeholder={isIyzicoPayment ? 'ornek@email.com' : 'ornek@email.com (isteğe bağlı)'}
                    />
                    {errors.email && (
                      <p className="mt-1 text-sm text-red-500">{errors.email}</p>
                    )}
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#242424]/55 lg:mt-2 lg:hidden">
                  Siparişinizle ilgili gerektiğinde sizinle bu bilgiler üzerinden iletişime geçeceğiz.
                </p>
              </CheckoutSection>

              {/* 2. Delivery Address */}
              <CheckoutSection title="Teslimat Adresi">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="addressLine" className="mb-1 block text-sm font-extrabold text-[#111111]">
                      Adres Satırı <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="addressLine"
                      name="addressLine"
                      value={formData.addressLine}
                      onChange={handleInputChange}
                      rows={3}
                      autoComplete="street-address"
                      className={`${textareaClass(Boolean(errors.addressLine))} min-h-[96px]`}
                      placeholder="Mahalle, sokak, cadde, bina no, daire no"
                    />
                    {errors.addressLine && (
                      <p className="mt-1 text-sm text-red-500">{errors.addressLine}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7.5rem]">
                    <div>
                      <label htmlFor="city" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        İl <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleInputChange}
                        autoComplete="address-level1"
                        className={inputClass(Boolean(errors.city))}
                        placeholder="İl"
                      />
                      {errors.city && (
                        <p className="mt-1 text-sm text-red-500">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="district" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        İlçe <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="district"
                        name="district"
                        value={formData.district}
                        onChange={handleInputChange}
                        autoComplete="address-level2"
                        className={inputClass(Boolean(errors.district))}
                        placeholder="İlçe"
                      />
                      {errors.district && (
                        <p className="mt-1 text-sm text-red-500">{errors.district}</p>
                      )}
                    </div>

                    <div className="md:col-span-2 lg:col-span-1">
                      <label htmlFor="postalCode" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        Posta Kodu
                      </label>
                      <input
                        type="text"
                        id="postalCode"
                        name="postalCode"
                        value={formData.postalCode}
                        onChange={handleInputChange}
                        className={inputClass(false)}
                        placeholder="34000"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="deliveryNote" className="mb-1 block text-sm font-extrabold text-[#111111]">
                      Teslimat Notu
                    </label>
                    <textarea
                      id="deliveryNote"
                      name="deliveryNote"
                      value={formData.deliveryNote}
                      onChange={handleInputChange}
                      rows={2}
                      className={`${textareaClass(false)} min-h-[80px]`}
                      placeholder="Kapı şifresi, adres tarifi vb."
                    />
                  </div>
                </div>
              </CheckoutSection>

              <CheckoutSection title="Kurumsal Fatura (isteğe bağlı)">
                <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="corporateInvoice"
                    checked={formData.corporateInvoice}
                    onChange={handleInputChange}
                    className="mt-1.5 h-4 w-4 rounded border-[#E8E2D8] text-[#35452E] focus:ring-[#35452E]"
                  />
                  <span className="text-sm font-extrabold text-[#111111]">Kurumsal fatura istiyorum.</span>
                </label>

                {formData.corporateInvoice && (
                  <div className="mt-4 space-y-4 lg:mt-3 lg:space-y-3">
                    <div>
                      <label htmlFor="companyName" className="mb-1 block text-sm font-extrabold text-[#111111]">
                        Firma Adı <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="companyName"
                        name="companyName"
                        value={formData.companyName}
                        onChange={handleInputChange}
                        className={inputClass(Boolean(errors.companyName))}
                        placeholder="Firma Adı"
                      />
                      {errors.companyName && (
                        <p className="mt-1 text-sm text-red-500">{errors.companyName}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="taxNumber" className="mb-1 block text-sm font-extrabold text-[#111111]">
                          Vergi Numarası <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="taxNumber"
                          name="taxNumber"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={11}
                          value={formData.taxNumber}
                          onChange={handleInputChange}
                          className={inputClass(Boolean(errors.taxNumber))}
                          placeholder="Vergi Numarası"
                        />
                        {errors.taxNumber && (
                          <p className="mt-1 text-sm text-red-500">{errors.taxNumber}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="taxOffice" className="mb-1 block text-sm font-extrabold text-[#111111]">
                          Vergi Dairesi <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="taxOffice"
                          name="taxOffice"
                          value={formData.taxOffice}
                          onChange={handleInputChange}
                          className={inputClass(Boolean(errors.taxOffice))}
                          placeholder="Vergi Dairesi"
                        />
                        {errors.taxOffice && (
                          <p className="mt-1 text-sm text-red-500">{errors.taxOffice}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CheckoutSection>

              <CheckoutSection title="Teslimat Yöntemi">
                <div className="flex min-h-[48px] flex-col justify-center rounded-lg border border-[#E8E2D8] bg-[#F7F3E8] px-4 py-3">
                  <p className="text-sm font-semibold text-[#242424]">Yurtiçi Kargo</p>
                  <p className="mt-1 text-sm text-[#242424]/75">
                    Siparişiniz genelde 1–3 iş günü içinde kargoya verilir.
                  </p>
                </div>
              </CheckoutSection>

              <CheckoutSection title="Ödeme Yöntemi">
                {onlinePromoActive && onlineMarketingLine && (
                  <div className="mb-4 rounded-lg bg-[#1B4332] px-4 py-3 text-white">
                    <p className="text-sm font-bold uppercase tracking-wide">
                      {`Online kartla %${
                        Number.isInteger(onlinePromoPercent)
                          ? onlinePromoPercent
                          : onlinePromoPercent
                      } indirim`}
                    </p>
                    <p className="mt-1 text-sm text-white/95">{onlineMarketingLine}</p>
                    {isIyzicoPayment && onlinePaymentDiscountAmount > 0.005 && (
                      <p className="mt-1 text-base">
                        Bu siparişte{' '}
                        <span className="retail-amount-on-dark">
                          {formatPrice(onlinePaymentDiscountAmount)} ₺
                        </span>{' '}
                        daha az ödersiniz. Ödenecek tutar:{' '}
                        <span className="retail-amount-on-dark-total">{formatPrice(total)} ₺</span>
                      </p>
                    )}
                  </div>
                )}
                <div className="space-y-3">
                  <label className={paymentOptionClass(formData.paymentMethod === 'siteden-odeme')}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="siteden-odeme"
                      checked={formData.paymentMethod === 'siteden-odeme'}
                      onChange={(e) => handleRadioChange('paymentMethod', e.target.value)}
                      className={radioClass}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-[#111111]">Online Kartla Güvenli Ödeme</span>
                        {onlinePromoActive && onlineMarketingLine && (
                          <span className="rounded-full bg-[#C55A19] px-2.5 py-1 text-xs font-bold text-white">
                            %{Number.isInteger(onlinePromoPercent) ? onlinePromoPercent : onlinePromoPercent} online kart indirimi
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#242424]/70">
                        iyzico güvenli ödeme altyapısı ile kredi/banka kartınızdan ödeme yapın.
                      </p>
                      {formData.paymentMethod === 'siteden-odeme' &&
                        onlinePromoActive &&
                        orderTotals.onlinePaymentDiscountPercent > 0 && (
                          <p className="mt-2 text-sm text-[#242424]">
                            Online ödeme indirimi:{' '}
                            <span className="retail-discount">
                              −{formatPrice(onlinePaymentDiscountAmount)} ₺
                            </span>
                            {onlinePaymentDiscountAmount > 0.005 && (
                              <>
                                {' '}
                                (ödenecek:{' '}
                                <span className="retail-amount-total">{formatPrice(total)} ₺</span>)
                              </>
                            )}
                          </p>
                        )}
                    </div>
                  </label>

                  <label className={paymentOptionClass(formData.paymentMethod === 'kapida-odeme')}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="kapida-odeme"
                      checked={formData.paymentMethod === 'kapida-odeme'}
                      onChange={(e) => handleRadioChange('paymentMethod', e.target.value)}
                      className={radioClass}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-extrabold text-[#111111]">Kapıda Ödeme</span>
                      {COD_FEE > 0 && (
                        <span className="ml-2 text-xs font-semibold text-[#242424]/75">
                          (+{COD_FEE} TL hizmet bedeli)
                        </span>
                      )}
                      <p className="mt-1 text-sm text-[#242424]/70">
                        Ödemenizi teslimat sırasında kargo görevlisine nakit veya kredi kartı ile yapabilirsiniz.
                      </p>
                      {formData.paymentMethod === 'kapida-odeme' && (
                        <div className="mt-3 space-y-2">
                          <p className="text-sm font-extrabold text-[#111111]">Kapıda tahsilat şekli</p>
                          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:gap-3">
                            <label
                              className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm ${
                                formData.codPaymentType === 'cash'
                                  ? 'border-[#35452E] bg-white font-extrabold text-[#111111]'
                                  : 'border-[#E8E2D8] bg-white/60 font-extrabold text-[#111111]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="codPaymentType"
                                value="cash"
                                checked={formData.codPaymentType === 'cash'}
                                onChange={(e) => handleRadioChange('codPaymentType', e.target.value)}
                                className={`${radioClass} mt-0`}
                              />
                              <span>Kapıda nakit</span>
                            </label>
                            <label
                              className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm ${
                                formData.codPaymentType === 'card'
                                  ? 'border-[#35452E] bg-white font-extrabold text-[#111111]'
                                  : 'border-[#E8E2D8] bg-white/60 font-extrabold text-[#111111]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="codPaymentType"
                                value="card"
                                checked={formData.codPaymentType === 'card'}
                                onChange={(e) => handleRadioChange('codPaymentType', e.target.value)}
                                className={`${radioClass} mt-0`}
                              />
                              <span>Kapıda kart (POS)</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </label>
                </div>
              </CheckoutSection>

              {/* 4. Confirmation */}
              <CheckoutSection title="Sipariş Onayı">
                <div className="space-y-4">
                  <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      id="termsAccepted"
                      name="termsAccepted"
                      checked={formData.termsAccepted}
                      onChange={handleInputChange}
                      className="mt-1 h-4 w-4 shrink-0 rounded text-[#35452E] focus:ring-[#35452E]"
                    />
                    <span className="text-sm font-extrabold text-[#111111]">
                      <Link
                        href="/mesafeli-satis-sozlesmesi"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2 hover:text-[#2a3724]"
                      >
                        Mesafeli satış sözleşmesini
                      </Link>
                      {' '}okudum, kabul ediyorum. <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {errors.termsAccepted && (
                    <p className="ml-7 text-sm text-red-500">{errors.termsAccepted}</p>
                  )}

                  <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      id="privacyAccepted"
                      name="privacyAccepted"
                      checked={formData.privacyAccepted}
                      onChange={handleInputChange}
                      className="mt-1 h-4 w-4 shrink-0 rounded text-[#35452E] focus:ring-[#35452E]"
                    />
                    <span className="text-sm font-extrabold text-[#111111]">
                      <Link
                        href="/kvkk"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2 hover:text-[#2a3724]"
                      >
                        Kişisel verilerimin işlenmesine ilişkin aydınlatma metnini
                      </Link>
                      {' '}okudum. <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {errors.privacyAccepted && (
                    <p className="ml-7 text-sm text-red-500">{errors.privacyAccepted}</p>
                  )}
                </div>
              </CheckoutSection>
            </form>

            {TURNSTILE_SITE_KEY ? (
              <CheckoutTurnstile ref={turnstileRef} siteKey={TURNSTILE_SITE_KEY} />
            ) : null}

            {/* Sipariş özeti — yalnızca mobil (< lg), Onay bölümünden sonra */}
            <div className="mt-6 lg:hidden">
              <CheckoutOrderSummary
                {...orderSummaryProps}
                couponInputId="checkout-coupon-code-mobile"
              />
            </div>

            {/* iyzico Checkout Form */}
            {showIyzicoForm && (
              <div className="mt-6 rounded-lg border border-[#E8E2D8] bg-white p-5 md:p-6">
                <h2 className="mb-4 font-playfair text-xl font-semibold text-[#242424]">Ödeme formu</h2>
                <div
                  id="iyzipay-checkout-form"
                  ref={iyzicoContainerRef}
                  className="responsive"
                />
              </div>
            )}
          </div>

          {/* Sipariş özeti — masaüstü (lg+); grid hücresi form yüksekliğinde, sticky kart içeride */}
          <div className="hidden min-w-0 lg:block lg:min-h-0 lg:self-stretch">
            <div
              className="lg:sticky lg:z-40 lg:flex lg:w-full lg:min-h-0 lg:flex-col lg:overflow-hidden"
              style={{
                top: stickyTop,
                maxHeight: `calc(100vh - ${stickyTop}px - 16px)`,
              }}
            >
              <CheckoutOrderSummary
                {...orderSummaryProps}
                couponInputId="checkout-coupon-code-desktop"
                stickyOnDesktop
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

