import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  resetWhatsappClickDedupeForTests,
  trackWhatsappClick,
} from './analytics';
import { META_CONSENT_STORAGE_KEY } from '@/lib/meta/consent';

const wholesalePayload = {
  source: 'wholesale_quote_modal',
  placement: 'wholesale_quote_modal',
  channel: 'wholesale',
  cart_value: 0,
  currency: 'TRY',
  item_count: 0,
};

function withBrowserShim(
  onGtag: (...args: unknown[]) => void,
  fn: () => void,
  consent: 'granted' | 'denied' | null = 'granted'
): void {
  const prev = globalThis.window;
  const storage = new Map<string, string>();
  if (consent) storage.set(META_CONSENT_STORAGE_KEY, consent);
  // @ts-expect-error test shim
  globalThis.window = {
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
    },
    location: { pathname: '/toptan-satis' },
    gtag: onGtag,
    fbq: () => {},
    setTimeout: () => 0,
  };
  try {
    fn();
  } finally {
    globalThis.window = prev;
  }
}

describe('trackWhatsappClick', () => {
  afterEach(() => {
    resetWhatsappClickDedupeForTests();
  });

  it('wholesale: sends whatsapp_click and wholesale_whatsapp_click once each', () => {
    const calls: unknown[] = [];
    withBrowserShim((...args) => calls.push(args), () => {
      trackWhatsappClick({
        source: 'wholesale_quote_modal',
        cartValue: 0,
        itemCount: 0,
      });
    });
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], ['event', 'whatsapp_click', wholesalePayload]);
    assert.deepEqual(calls[1], ['event', 'wholesale_whatsapp_click', wholesalePayload]);
  });

  it('dedupes duplicate trackWhatsappClick (single user click)', () => {
    const calls: unknown[] = [];
    withBrowserShim((...args) => calls.push(args), () => {
      trackWhatsappClick({
        source: 'wholesale_contact_band',
        cartValue: 0,
        itemCount: 0,
      });
      trackWhatsappClick({
        source: 'wholesale_contact_band',
        cartValue: 0,
        itemCount: 0,
      });
    });
    assert.equal(calls.length, 2);
  });

  it('retail: only whatsapp_click, no wholesale_whatsapp_click', () => {
    const calls: unknown[] = [];
    withBrowserShim((...args) => calls.push(args), () => {
      trackWhatsappClick({ source: 'cart', cartValue: 100, itemCount: 2 });
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.[1], 'whatsapp_click');
    const payload = calls[0]?.[2] as { channel: string; source: string };
    assert.equal(payload.channel, 'retail');
    assert.equal(payload.source, 'cart');
  });

  it('wholesale_product_detail uses wholesale events', () => {
    const calls: unknown[] = [];
    withBrowserShim((...args) => calls.push(args), () => {
      trackWhatsappClick({
        source: 'wholesale_product_detail',
        cartValue: 0,
        itemCount: 0,
      });
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[1]?.[1], 'wholesale_whatsapp_click');
    const payload = calls[1]?.[2] as { source: string };
    assert.equal(payload.source, 'wholesale_product_detail');
  });
});