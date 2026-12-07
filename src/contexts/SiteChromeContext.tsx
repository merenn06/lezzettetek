'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type SiteChromeContextValue = {
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  modalSuppressCount: number;
  registerModalSuppress: () => () => void;
};

const SiteChromeContext = createContext<SiteChromeContextValue | undefined>(undefined);

export function SiteChromeProvider({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [modalSuppressCount, setModalSuppressCount] = useState(0);

  const registerModalSuppress = useCallback(() => {
    setModalSuppressCount((c) => c + 1);
    return () => setModalSuppressCount((c) => Math.max(0, c - 1));
  }, []);

  const value = useMemo(
    () => ({
      mobileNavOpen,
      setMobileNavOpen,
      authModalOpen,
      setAuthModalOpen,
      modalSuppressCount,
      registerModalSuppress,
    }),
    [mobileNavOpen, authModalOpen, modalSuppressCount, registerModalSuppress]
  );

  return <SiteChromeContext.Provider value={value}>{children}</SiteChromeContext.Provider>;
}

export function useSiteChrome() {
  const ctx = useContext(SiteChromeContext);
  if (!ctx) {
    throw new Error('useSiteChrome must be used within SiteChromeProvider');
  }
  return ctx;
}

/** Ürün lightbox vb. açıkken mobil FAB’ı gizlemek için */
export function useSuppressMobileShopFab(suppress: boolean) {
  const { registerModalSuppress } = useSiteChrome();

  useEffect(() => {
    if (!suppress) return;
    return registerModalSuppress();
  }, [suppress, registerModalSuppress]);
}