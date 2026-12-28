import type { Metadata } from "next";
import { Suspense } from "react";
import { Playfair_Display, Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CartProvider } from "@/contexts/CartContext";
import { FreeShippingPromoProvider } from "@/contexts/FreeShippingPromoContext";
import { SiteChromeProvider } from "@/contexts/SiteChromeContext";
import { FlyToCartProvider } from "@/contexts/FlyToCartContext";
import { isFreeShippingPromoActive } from "@/lib/shipping/free-shipping-promo";
import MiniCart from "@/components/MiniCart";
import CartAddedToast from "@/components/cart/CartAddedToast";
import MobileShopFloatingButtons from "@/components/mobile/MobileShopFloatingButtons";
import FlyToCartAnimation from "@/components/FlyToCartAnimation";
import MetaPixel from "@/components/analytics/MetaPixel";
import MetaPageViewTracker from "@/components/analytics/MetaPageViewTracker";
import MetaFbclidCapture from "@/components/analytics/MetaFbclidCapture";
import MarketingConsentBanner from "@/components/consent/MarketingConsentBanner";
import GoogleAdsConsentSync from "@/components/analytics/GoogleAdsConsentSync";
import MarketingAttributionTracker from "@/components/analytics/MarketingAttributionTracker";

const playfair = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tek Lezzet",
  description: "Tek Lezzet - Doğal ve Taze Ürünler",
  verification: {
    google: "kMWicVXQeB6XgXuaE8VyEbIaXPF1_vvNU2CWEaKVxOI",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
      { url: '/icon.png', sizes: 'any', type: 'image/png' },
    ],
    apple: [
      { url: '/icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${playfair.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col">
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-P70KBVS3CT"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('consent', 'default', {
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              analytics_storage: 'granted',
              wait_for_update: 500
            });
            gtag('config', 'G-P70KBVS3CT');
          `}
        </Script>
        <MetaPixel />
        <GoogleAdsConsentSync />
        <CartProvider>
          <FreeShippingPromoProvider initialActive={isFreeShippingPromoActive(new Date())}>
            <SiteChromeProvider>
              <FlyToCartProvider>
                <Suspense fallback={null}>
                  <MetaFbclidCapture />
                  <MarketingAttributionTracker />
                </Suspense>
                <MetaPageViewTracker />
                <Header />
                <main className="flex-1">
                  {children}
                </main>
                <Footer />
                <MiniCart />
                <CartAddedToast />
                <MobileShopFloatingButtons />
                <FlyToCartAnimation />
                <MarketingConsentBanner />
              </FlyToCartProvider>
            </SiteChromeProvider>
          </FreeShippingPromoProvider>
        </CartProvider>
      </body>
    </html>
  );
}

