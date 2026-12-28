import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRetailSinglePrices,
  RETAIL_SINGLE_PACK_REFERENCE,
  singlePriceFromPack,
} from './retail-single-price';

describe('single price from pack', () => {
  it('1000 TL üzerindeki pakete 25 TL ekler ve 5 TL’ye yuvarlar', () => {
    assert.equal(singlePriceFromPack(1245, 4), 335);
    assert.equal(singlePriceFromPack(1395, 4), 375);
    assert.equal(singlePriceFromPack(1095, 4), 300);
    assert.equal(singlePriceFromPack(1145, 3), 405);
  });

  it('1000 TL ve altındaki pakete 10 TL ekler', () => {
    assert.equal(singlePriceFromPack(1000, 4), 260);
    assert.equal(singlePriceFromPack(795, 3), 275);
    assert.equal(singlePriceFromPack(995, 3), 340);
    assert.equal(singlePriceFromPack(645, 3), 225);
  });

  it('tekli enginar salatası admin fiyatını korur, diğer teklilerin fiyatı paketten gelir', () => {
    assert.equal('tekli-enginar-salatasi' in RETAIL_SINGLE_PACK_REFERENCE, false);

    const priced = applyRetailSinglePrices([
      { slug: 'tekli-enginar-salatasi', price: 465 },
      { slug: 'soslu-enginar', price: 1395 },
      { slug: 'urun-tek-enginar', price: 999 },
      { slug: '4lu-enginar-4-adet', price: 1245 },
    ]);
    assert.deepEqual(
      priced.map((product) => product.price),
      [465, 1395, 335, 1245]
    );
  });
});
