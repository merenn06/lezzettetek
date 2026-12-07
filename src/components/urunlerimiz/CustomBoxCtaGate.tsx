'use client';

import { useEffect, useState } from 'react';
import CustomBoxCtaStrip from './CustomBoxCtaStrip';

export default function CustomBoxCtaGate() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/custom-box/config', { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled && data?.enabled === true) setEnabled(true);
      } catch {
        /* kapalı varsay */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!enabled) return null;
  return <CustomBoxCtaStrip />;
}