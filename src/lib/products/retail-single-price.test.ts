import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { singlePriceFromPack } from './retail-single-price';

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
});
