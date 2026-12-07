"use client";

import { openMarketingConsentPreferences } from "@/lib/meta/consent";

type CookiePreferencesLinkProps = {
  className?: string;
};

export default function CookiePreferencesLink({
  className = 'text-gray-600 hover:text-green-700 transition-colors',
}: CookiePreferencesLinkProps) {
  return (
    <button
      type="button"
      onClick={() => openMarketingConsentPreferences()}
      className={className}
    >
      Çerez Tercihleri
    </button>
  );
}