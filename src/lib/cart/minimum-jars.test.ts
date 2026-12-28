import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateJarMinimum, isSingleJarProduct, MIN_RETAIL_JARS } from './minimum-jars';

describe('minimum kavanoz kuralı (kaldırıldı — tekli sipariş serbest)', () => {
  it('MIN_RETAIL_JARS 1 olur', () => {
    assert.equal(MIN_RETAIL_JARS, 1);
  });

  it('tek kavanoz siparişe izin verir', () => {
    const state = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Enginar Salatası', slug: 'tekli-enginar-salatasi' }, quantity: 1 },
    ]);
    assert.equal(state.allowed, true);
    assert.equal(state.applies, false);
    assert.equal(state.deficit, 0);
    assert.equal(state.message, null);
  });

  it('iki kavanoz veya boş sepet engellenmez', () => {
    assert.equal(
      evaluateJarMinimum([{ product: { name: 'Bezelye', slug: 'urun-bezelye' }, quantity: 2 }]).allowed,
      true
    );
    assert.equal(evaluateJarMinimum([]).allowed, true);
  });

  it('isSingleJarProduct tekli ve çoklu paketleri ayırt etmeye devam eder', () => {
    assert.equal(isSingleJarProduct({ name: 'Bezelye', slug: 'urun-bezelye' }), true);
    assert.equal(
      isSingleJarProduct({ name: '4 Al 3 Öde Enginar Salatası', slug: 'soslu-enginar' }),
      false
    );
  });
});
