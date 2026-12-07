'use client';

import { useCallback, useRef } from 'react';
import { buildWhatsappUrl } from '@/lib/whatsapp/build-whatsapp-url';
import { trackWhatsappClick } from '@/lib/whatsapp/analytics';
import type { WhatsappClickSource } from '@/lib/whatsapp/constants';

type WhatsAppSupportLinkProps = {
  message: string;
  source: WhatsappClickSource;
  cartValue?: number;
  itemCount?: number;
  children: React.ReactNode;
  className?: string;
  'aria-label'?: string;
};

export default function WhatsAppSupportLink({
  message,
  source,
  cartValue = 0,
  itemCount = 0,
  children,
  className = '',
  'aria-label': ariaLabel,
}: WhatsAppSupportLinkProps) {
  const href = buildWhatsappUrl(message);
  const clickGuard = useRef(false);

  const onClick = useCallback(() => {
    if (clickGuard.current) return;
    clickGuard.current = true;
    trackWhatsappClick({ source, cartValue, itemCount });
    window.setTimeout(() => {
      clickGuard.current = false;
    }, 1000);
  }, [source, cartValue, itemCount]);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={className}
      aria-label={ariaLabel}
    >
      {children}
    </a>
  );
}