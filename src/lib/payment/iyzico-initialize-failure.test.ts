import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { iyzicoFailureCustomerMessage, recordIyzicoInitializeFailure } from './iyzico-initialize-failure';

function fakeSupabase(rows: Array<{ id: string }>) {
  const calls: Array<[string, unknown[]]> = [];
  const builder: Record<string, unknown> = {};
  for (const name of ['from', 'update', 'eq', 'in', 'or']) {
    builder[name] = (...args: unknown[]) => {
      calls.push([name, args]);
      return builder;
    };
  }
  builder.select = async () => ({ data: rows, error: null });
  return { sb: builder as unknown as SupabaseClient, calls };
}

describe('iyzico başlatma hatası', () => {
  it('siparişi silmeden başarısız işaretler ve nedeni kaydeder', async () => {
    const { sb, calls } = fakeSupabase([{ id: 'o1' }]);
    const recorded = await recordIyzicoInitializeFailure(
      sb,
      { id: 'o1' },
      { code: 5, message: 'email hatalı format ile gönderilmiştir' }
    );
    assert.equal(recorded, true);
    assert.deepEqual(calls.find(([name]) => name === 'update')?.[1][0], {
      status: 'payment_failed',
      payment_status: 'failed',
      payment_provider: 'iyzico',
      payment_error_code: '5',
      payment_error_message: 'email hatalı format ile gönderilmiştir',
    });
    assert.ok(calls.some(([name, args]) => name === 'or' && String(args[0]).includes('neq.paid')));
  });

  it('tutar uyuşmazlığı incelemesindeki siparişe dokunmaz', async () => {
    const { sb, calls } = fakeSupabase([]);
    const order = { id: 'o1', payment_error_message: 'paid_price_mismatch:paid=1:expected=2' };
    assert.equal(await recordIyzicoInitializeFailure(sb, order, { message: 'x' }), false);
    assert.equal(calls.length, 0);
  });

  it('müşteriye anlaşılır metin verir, API ayrıntısını göstermez', () => {
    assert.match(
      iyzicoFailureCustomerMessage({ code: '5', message: 'email hatalı format ile gönderilmiştir' }),
      /e-posta adresinizi kontrol edip/
    );
    assert.doesNotMatch(
      iyzicoFailureCustomerMessage({ code: '1001', message: 'api bilgileri bulunamadı' }),
      /api/i
    );
    assert.match(iyzicoFailureCustomerMessage({ code: '11', message: 'Geçersiz istek' }), /Geçersiz istek\. Kartınızdan/);
  });
});
