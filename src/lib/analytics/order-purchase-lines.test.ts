import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import {
  buildGa4PurchaseLinesFromSnapshot,
  buildMetaPurchaseItemsFromSnapshot,
  isRetailPurchaseOrderLine,
} from './order-purchase-lines';
import { buildGa4PurchasePayload } from './ga4-purchase';
import { buildPurchaseEventData } from '@/lib/meta/purchase';
import { buildPurchaseEventId } from '@/lib/meta/eventId';
import { shouldSendBrowserPurchaseEvent } from './order-purchase-eligibility';

describe('purchase analytics lines', () => {
  it('excludes placeholder and expands custom box jar lines', () => {
    assert.equal(
      isRetailPurchaseOrderLine({
        product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
        line_type: 'custom_box',
      }),
      false
    );

    const meta = buildMetaPurchaseItemsFromSnapshot({
      retailLines: [
        {
          product_id: 'p-995',
          product_name: '995 Paket',
          quantity: 1,
          unit_price: 995,
        },
        {
          product_id: CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID,
          quantity: 1,
          unit_price: 569.7,
          line_type: 'custom_box',
        },
      ],
      boxLines: [
        {
          custom_box_product_id: 'cbp-1',
          source_product_id: 'p-garnitur',
          display_name: 'Garnitür',
          quantity: 2,
          unit_jar_price: 120,
        },
        {
          custom_box_product_id: 'cbp-2',
          source_product_id: 'p-enginar',
          display_name: 'Enginar',
          quantity: 4,
          unit_jar_price: 80,
        },
      ],
    });

    assert.deepEqual(
      meta.map((m) => m.product_id).sort(),
      ['p-995', 'p-enginar', 'p-garnitur']
    );
    assert.equal(meta.find((m) => m.product_id === 'p-garnitur')?.quantity, 2);
  });

  it('meta purchase uses order total and purchase_{orderId}', () => {
    const items = buildMetaPurchaseItemsFromSnapshot({
      retailLines: [
        {
          product_id: 'p1',
          quantity: 2,
          unit_price: 100,
        },
      ],
      boxLines: [],
    });
    const event = buildPurchaseEventData(
      { id: 'ord-42', total_price: 1259.15 },
      items
    );
    assert.ok(event);
    assert.equal(event.eventId, buildPurchaseEventId('ord-42'));
    assert.equal(event.currency, 'TRY');
    assert.equal(event.value, 1259.15);
  });

  it('GA4 purchase payload includes shipping snapshot', () => {
    const ga4Items = buildGa4PurchaseLinesFromSnapshot({
      retailLines: [
        {
          product_id: 'p1',
          product_name: 'Ürün',
          quantity: 1,
          unit_price: 1195,
        },
      ],
      boxLines: [],
    });
    const payload = buildGa4PurchasePayload('ord-1', 1259.15, ga4Items, {
      shipping: 100,
      couponDiscount: 0,
      onlinePaymentDiscount: 35.85,
    });
    assert.ok(payload);
    assert.equal(payload!.transaction_id, 'ord-1');
    assert.equal(payload!.shipping, 100);
    assert.equal(payload!.value, 1159.15);
    assert.equal('tax' in (payload as object), false);
  });
});

describe('purchase browser eligibility', () => {
  it('blocks paid_price_mismatch manual review orders', () => {
    assert.equal(
      shouldSendBrowserPurchaseEvent({
        payment_method: 'iyzico',
        payment_status: 'failed',
        status: 'pending_payment',
        payment_error_message: 'paid_price_mismatch:paid=1',
      }),
      false
    );
  });

  it('iyzico paid orders fire purchase', () => {
    assert.equal(
      shouldSendBrowserPurchaseEvent({
        payment_method: 'iyzico',
        payment_status: 'paid',
        status: 'paid',
      }),
      true
    );
  });

  it('kapıda ödeme sipariş oluşturulunca purchase (mevcut politika)', () => {
    assert.equal(
      shouldSendBrowserPurchaseEvent({
        payment_method: 'kapida',
        payment_status: 'awaiting_payment',
        status: 'yeni',
      }),
      true
    );
  });

  it('havale ödenmeden purchase gönderilmez', () => {
    assert.equal(
      shouldSendBrowserPurchaseEvent({
        payment_method: 'havale',
        payment_status: null,
        status: 'yeni',
      }),
      false
    );
  });
});