import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateJarMinimum, isSingleJarProduct, JAR_MINIMUM_COMPLETE_LABEL } from './minimum-jars';

describe('minimum jars', () => {
  it('manav ürününü kavanoz saymaz ve şartı kaldırmaz', () => {
    const nar = { product: { name: 'Nar', slug: 'nar', sales_channel: 'manav' }, quantity: 3 };
    const bezelye = { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 };

    assert.equal(isSingleJarProduct(nar.product), false);
    assert.equal(evaluateJarMinimum([nar]).allowed, true);
    assert.equal(evaluateJarMinimum([nar]).applies, false);

    const mixed = evaluateJarMinimum([nar, bezelye]);
    assert.equal(mixed.allowed, false);
    assert.equal(mixed.deficit, 2);
  });

  it('farklı tekli ürünlerin toplamı 3 olunca geçişe izin verir', () => {
    const state = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Enginar', slug: 'urun-ithal-enginar' }, quantity: 1 },
      { product: { name: 'Tek Lezzet Enginar Salatası', slug: 'tekli-enginar-salatasi' }, quantity: 1 },
      { product: { name: 'Tek Lezzet Bamya Turşusu', slug: 'urun-tekli-bamya-tursusu' }, quantity: 1 },
    ]);
    assert.equal(state.allowed, true);
    assert.equal(state.deficit, 0);
  });

  it('eksik kavanoz sayısını söyler', () => {
    const one = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 },
    ]);
    assert.equal(one.allowed, false);
    assert.equal(one.message, 'Siparişinizi tamamlamak için 2 kavanoz daha ekleyin.');

    const two = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 2 },
    ]);
    assert.equal(two.message, 'Siparişinizi tamamlamak için 1 kavanoz daha ekleyin.');
  });

  it('hazır paketi ve taze enginarı tek başına kabul eder', () => {
    assert.equal(
      evaluateJarMinimum([
        { product: { name: '4 Adet Tek Lezzet 5\'li Enginar 5-6cm', slug: '4-adet-5li-enginar' }, quantity: 1 },
      ]).allowed,
      true
    );
    assert.equal(
      evaluateJarMinimum([
        { product: { name: '20 Adet Taze Enginar 7-9 cm', slug: 'urun-20-taze-enginar' }, quantity: 1 },
      ]).allowed,
      true
    );
  });

  it('paketin içindeki kavanozları minimuma sayar', () => {
    const state = evaluateJarMinimum([
      { product: { name: '3 Adet Tek Lezzet Bezelye', slug: '4_adet_bezelye' }, quantity: 1 },
      { product: { name: 'Tek Lezzet Garnitür', slug: 'urun-garnitur' }, quantity: 1 },
    ]);
    assert.equal(state.allowed, true);
  });

  it('kampanya paketi tek kavanoz şartını kaldırır', () => {
    for (const slug of [
      'urun-20-taze-enginar',
      'urun-30-taze-enginar',
      'urun-50-taze-enginar',
      'urun-100-taze-enginar',
      'soslu-enginar',
      '9-kavanoz-lezzet-paketi',
    ]) {
      const state = evaluateJarMinimum([
        { product: { name: 'Kampanya paketi', slug }, quantity: 1 },
        { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 },
      ]);
      assert.equal(state.allowed, true, slug);
      assert.equal(state.waived, true, slug);
      assert.equal(state.message, null, slug);
    }
  });

  it('kampanya paketi çıkınca tekli şartı geri gelir', () => {
    const state = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 2 },
    ]);
    assert.equal(state.allowed, false);
    assert.equal(state.waived, false);
    assert.equal(state.deficit, 1);
  });

  it('ürün adı kampanya paketini tanımaz', () => {
    const state = evaluateJarMinimum([
      { product: { name: '20 Adet Taze Enginar 7-9 cm', slug: 'baska-urun' }, quantity: 1 },
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 },
    ]);
    assert.equal(state.waived, false);
    assert.equal(state.allowed, false);
  });

  it('tekli ile paketi ayırır', () => {
    assert.equal(isSingleJarProduct({ name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }), true);
    assert.equal(isSingleJarProduct({ name: '1 Adet Bakla', slug: 'urun-teklibakla' }), true);
    assert.equal(isSingleJarProduct({ name: '3 Adet Tek Lezzet Bezelye', slug: '4_adet_bezelye' }), false);
    assert.equal(isSingleJarProduct({ name: '20 Adet Taze Enginar', slug: 'urun-20-taze-enginar' }), false);
    assert.equal(
      isSingleJarProduct({ name: '4 Al 3 Öde Enginar Salatası', slug: 'soslu-enginar' }),
      false
    );
    assert.equal(
      isSingleJarProduct({
        name: 'Tek Lezzet 9 Kavanoz Lezzet Paketi',
        slug: '9-kavanoz-lezzet-paketi',
      }),
      false
    );
  });

  it('9 kavanoz kampanya paketini tek başına kabul eder', () => {
    const alone = evaluateJarMinimum([
      {
        product: {
          name: 'Tek Lezzet 9 Kavanoz Lezzet Paketi',
          slug: '9-kavanoz-lezzet-paketi',
        },
        quantity: 1,
      },
    ]);
    assert.equal(alone.allowed, true);
    assert.equal(alone.waived, true);
    assert.equal(alone.message, null);
  });

  it('soslu enginar salatasını tek başına kabul eder ve tekli şartını kaldırır', () => {
    const alone = evaluateJarMinimum([
      { product: { name: '4 Al 3 Öde Enginar Salatası', slug: 'soslu-enginar' }, quantity: 1 },
    ]);
    assert.equal(alone.allowed, true);
    assert.equal(alone.waived, true);
    assert.equal(alone.message, null);

    const withFresh = evaluateJarMinimum([
      { product: { name: '20 Adet Taze Enginar', slug: 'urun-20-taze-enginar' }, quantity: 1 },
      { product: { name: '4 Al 3 Öde Enginar Salatası', slug: 'soslu-enginar' }, quantity: 1 },
    ]);
    assert.equal(withFresh.allowed, true);
    assert.equal(withFresh.waived, true);

    const withSingle = evaluateJarMinimum([
      { product: { name: '4 Al 3 Öde Enginar Salatası', slug: 'soslu-enginar' }, quantity: 1 },
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 },
    ]);
    assert.equal(withSingle.allowed, true);
    assert.equal(withSingle.waived, true);
    assert.equal(withSingle.message, null);
    assert.equal(withSingle.progressLabel, 'Kampanya paketi sepetinizde. Minimum 3 kavanoz şartı kalktı.');
  });

  it('tekli kavanozlarda üç adımlı ilerlemeyi söyler', () => {
    const one = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 1 },
    ]);
    assert.equal(one.applies, true);
    assert.equal(one.filled, 1);
    assert.equal(one.progressLabel, 'Siparişinizi tamamlamak için 2 kavanoz daha ekleyin.');

    const two = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 2 },
    ]);
    assert.equal(two.filled, 2);
    assert.equal(two.progressLabel, 'Siparişinizi tamamlamak için 1 kavanoz daha ekleyin.');

    const three = evaluateJarMinimum([
      { product: { name: 'Tek Lezzet Bezelye', slug: 'urun-bezelye' }, quantity: 3 },
    ]);
    assert.equal(three.allowed, true);
    assert.equal(three.message, null);
    assert.equal(three.filled, 3);
    assert.equal(three.progressLabel, JAR_MINIMUM_COMPLETE_LABEL);
  });
});
