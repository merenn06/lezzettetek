import { getGtag } from '@/lib/analytics/gtag';
import { buildMetaEventId } from '@/lib/meta/eventId';
import { META_EVENT_NAMES } from '@/lib/meta/constants';
import { trackMetaPixelEvent } from '@/lib/meta/pixel';
import type { WhatsappClickSource } from './constants';

export type WhatsappClickAnalytics = {
  source: WhatsappClickSource;
  cartValue: number;
  itemCount: number;
};

const firedClickKeys = new Set<string>();

function clickDedupeKey(source: WhatsappClickSource, cartValue: number, itemCount: number): string {
  return `${source}|${cartValue}|${itemCount}`;
}

/**
 * GA4 whatsapp_click + Meta Contact (Purchase değil). Kişisel veri gönderilmez.
 */
export function trackWhatsappClick(params: WhatsappClickAnalytics): void {
  if (typeof window === 'undefined') return;

  const key = clickDedupeKey(params.source, params.cartValue, params.itemCount);
  if (firedClickKeys.has(key)) return;
  firedClickKeys.add(key);
  window.setTimeout(() => firedClickKeys.delete(key), 800);

  const gtag = getGtag();
  if (gtag) {
    gtag('event', 'whatsapp_click', {
      source: params.source,
      cart_value: params.cartValue,
      currency: 'TRY',
      item_count: params.itemCount,
    });
  }

  const eventId = buildMetaEventId(
    META_EVENT_NAMES.CONTACT,
    `whatsapp_${params.source}_${Date.now()}`
  );
  trackMetaPixelEvent(
    META_EVENT_NAMES.CONTACT,
    {
      content_name: params.source,
      value: params.cartValue,
      currency: 'TRY',
      num_items: params.itemCount,
    },
    eventId,
    window.location.pathname
  );
}