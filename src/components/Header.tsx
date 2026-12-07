"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useSiteChrome } from "@/contexts/SiteChromeContext";
import AccountButton from "./AccountButton";
import AuthModal from "./AuthModal";
import HeaderSearch from "./HeaderSearch";

export default function Header() {
  const pathname = usePathname();
  const {
    mobileNavOpen: mobileOpen,
    setMobileNavOpen: setMobileOpen,
    authModalOpen,
    setAuthModalOpen,
  } = useSiteChrome();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');
  const { toggleMiniCart, getTotalItems } = useCart();
  const totalItems = getTotalItems();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/user', { cache: 'no-store' });
        const data = await res.json();
        setIsLoggedIn(!!data.user);
      } catch {
        setIsLoggedIn(false);
      }
    };
    checkAuth();
    const handleAuthStateChange = () => void checkAuth();
    window.addEventListener('auth-state-changed', handleAuthStateChange);
    return () => window.removeEventListener('auth-state-changed', handleAuthStateChange);
  }, [pathname]);

  const links = [
    { href: "/", label: "Ana Sayfa", campaign: false as const },
    { href: "/urunlerimiz", label: "Ürünlerimiz", campaign: false as const },
    { href: "/995-kampanyasi", label: "🔥 995 TL KAMPANYASI", campaign: true as const },
    { href: "/toptan-satis", label: "Toptan Satış", campaign: false as const },
    { href: "/tarifler", label: "Tarifler", campaign: false as const },
    { href: "/hakkimizda", label: "Hakkımızda", campaign: false as const },
    { href: "/iletisim", label: "İletişim", campaign: false as const },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const isCampaign995Active = pathname.startsWith("/995-kampanyasi");

  return (
    <header id="site-header" className="sticky top-0 z-50 bg-white">
      <div className="border-b border-[#E8E2D8]/60">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 md:gap-6 md:py-3.5">
          <Link href="/" className="shrink-0" aria-label="Tek Lezzet ana sayfa">
            <Image
              src="/ana-sayfa-logo.webp"
              alt="Tek Lezzet"
              width={250}
              height={70}
              className="h-[50px] w-auto md:h-[60px]"
              priority
              sizes="(max-width: 768px) 150px, 200px"
            />
          </Link>

          <div className="hidden min-w-0 flex-1 md:block">
            <Suspense fallback={null}>
              <HeaderSearch className="max-w-2xl mx-auto" />
            </Suspense>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
            <div className="hidden md:block">
              <AccountButton
                isLoggedIn={isLoggedIn}
                variant="desktop"
                onOpenLogin={() => {
                  setAuthModalTab('login');
                  setAuthModalOpen(true);
                }}
                onOpenSignup={() => {
                  setAuthModalTab('signup');
                  setAuthModalOpen(true);
                }}
              />
            </div>

            <button
              type="button"
              data-cart-trigger
              onClick={toggleMiniCart}
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#35452E] transition-colors hover:bg-[#F7F3E8]"
              aria-label="Sepeti aç"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {totalItems > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#35452E] px-1 text-[11px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#35452E] hover:bg-[#F7F3E8] md:hidden"
              aria-label="Menüyü aç"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="border-t border-[#E8E2D8]/40 px-4 pb-3 md:hidden">
          <Suspense fallback={null}>
            <HeaderSearch />
          </Suspense>
        </div>
      </div>

      <nav
        className="hidden border-b border-[#E8E2D8]/50 bg-white md:block"
        aria-label="Ana menü"
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-center gap-1 px-4 py-2 lg:gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-md px-3 py-1.5 text-[15px] transition-colors md:text-base ${
                link.campaign
                  ? `font-semibold tracking-wide text-[#35452E] hover:text-[#2a3724] ${
                      isCampaign995Active
                        ? 'bg-[#F7F3E8] ring-1 ring-[#B59A62]/40'
                        : 'bg-[#F7F3E8]/90 hover:bg-[#F7F3E8]'
                    }`
                  : `font-semibold ${
                      isActive(link.href)
                        ? 'text-[#35452E]'
                        : 'text-[#242424] hover:text-[#35452E]'
                    }`
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>

      {mobileOpen && (
        <nav className="border-b border-[#E8E2D8] bg-white px-4 py-4 md:hidden" aria-label="Mobil menü">
          <AccountButton
            isLoggedIn={isLoggedIn}
            variant="mobile"
            onOpenLogin={() => {
              setAuthModalTab('login');
              setAuthModalOpen(true);
              setMobileOpen(false);
            }}
            onOpenSignup={() => {
              setAuthModalTab('signup');
              setAuthModalOpen(true);
              setMobileOpen(false);
            }}
          />
          <div className="mt-4 flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-3 text-[15px] md:text-base ${
                  link.campaign
                    ? 'bg-[#F7F3E8] font-semibold text-[#35452E]'
                    : `font-semibold ${
                        isActive(link.href) ? 'bg-[#F7F3E8] text-[#35452E]' : 'text-[#242424]'
                      }`
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          void (async () => {
            try {
              const res = await fetch('/api/auth/user');
              const data = await res.json();
              setIsLoggedIn(!!data.user);
            } catch {
              setIsLoggedIn(false);
            }
          })();
        }}
        initialTab={authModalTab}
      />
    </header>
  );
}