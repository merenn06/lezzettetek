"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { observeMarketingAttributionFromBrowser } from "@/lib/attribution/marketing-attribution-store";
import { isOrderSourceAttributionClientEnabled } from "@/lib/attribution/feature-flag";

export default function MarketingAttributionTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastKeyRef = useRef<string>("");

  useEffect(() => {
    if (!isOrderSourceAttributionClientEnabled()) return;
    const search = searchParams?.toString() ?? "";
    const key = `${pathname}?${search}`;
    if (key === lastKeyRef.current) return;
    lastKeyRef.current = key;

    const href = typeof window !== "undefined" ? window.location.href : key;
    const referrer = typeof document !== "undefined" ? document.referrer : "";
    observeMarketingAttributionFromBrowser({ href, referrer });
  }, [pathname, searchParams]);

  return null;
}